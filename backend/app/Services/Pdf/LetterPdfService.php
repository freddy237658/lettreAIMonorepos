<?php

namespace App\Services\Pdf;

use App\Models\Letter;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;

class LetterPdfService
{
    // À incrémenter dès qu'on modifie les vues Blade ou LetterViewModel :
    // les PDF déjà enregistrés deviennent obsolètes et sont régénérés.
    private const RENDER_VERSION = 4; // 2 : mise en page « canvas » ; 3 : polices, formes/icônes SVG, photo, signature ; 4 : décors répétés derrière le texte

    // Disque PRIVÉ (storage/app/private) : une lettre contient des données personnelles,
    // elle ne doit jamais être accessible par une simple URL (§11, §18).
    private const PDF_DISK = 'local';

    /**
     * Renvoie le chemin du PDF de la lettre, en le générant si nécessaire.
     * Le chemin contient l'empreinte du contenu : même empreinte = même PDF, on le réutilise.
     */
    public function pathFor(Letter $letter): string
    {
        // loadMissing charge les relations seulement si elles ne le sont pas déjà.
        $letter->loadMissing(['template', 'user']);

        $disk = Storage::disk(self::PDF_DISK);
        $path = "pdfs/{$letter->user_id}/{$letter->id}-{$this->fingerprint($letter)}.pdf";

        if ($letter->pdf_path === $path && $disk->exists($path)) {
            return $path; // déjà généré, rien n'a changé
        }

        // DomPDF installe les polices @font-face dans ce dossier (cache) : il doit exister et être inscriptible.
        File::ensureDirectoryExists(storage_path('fonts'));

        $binary = Pdf::loadView('pdf.letter', $this->viewData($letter))
            ->setPaper('a4', 'portrait')
            ->output();

        $disk->put($path, $binary);

        // L'ancienne version est devenue obsolète : on la supprime pour ne pas accumuler de fichiers.
        if ($letter->pdf_path && $letter->pdf_path !== $path) {
            $disk->delete($letter->pdf_path);
        }

        // DB::table() met à jour SANS toucher à updated_at : générer un PDF ne
        // "modifie" pas la lettre (sinon elle remonterait en tête de l'historique).
        DB::table('letters')->where('id', $letter->id)->update(['pdf_path' => $path]);
        $letter->setAttribute('pdf_path', $path)->syncOriginalAttribute('pdf_path');

        return $path;
    }

    /** Prépare les variables de la vue en combinant la lettre, son modèle et son propriétaire. */
    private function viewData(Letter $letter): array
    {
        $date = $letter->created_at->copy()->locale('fr');
        $day = $date->day === 1 ? '1er' : (string) $date->day; // "1er octobre", mais "2 octobre"

        return LetterViewModel::make(
            title: $letter->title,
            content: (string) $letter->content,
            data: (array) $letter->data,
            style: (array) $letter->style,
            layout: $letter->template->layout,
            design: (array) $letter->template->design,
            formattedDate: $day.' '.$date->translatedFormat('F Y'),
            // La signature est celle du PROPRIÉTAIRE de la lettre (pas de la personne qui
            // télécharge : un admin peut ouvrir la lettre d'un autre via la Policy).
            signatureUri: $this->signatureDataUri($letter->user->signature_path),
            // Images de décoration d'un modèle « canvas » (déposées via l'API d'upload de l'admin).
            assetUri: fn (string $path): ?string => $this->signatureDataUri($path),
            // Photo de profil et signature placées librement dans le design (découpées/ajustées à la boîte).
            photoUri: fn (array $el): ?string => $this->userImage($letter->user, $el),
        );
    }

    /** Photo (rognée + masque) ou signature (ajustée) de l'utilisateur, aux dimensions de l'élément du design. */
    private function userImage(\App\Models\User $user, array $el): ?string
    {
        $path = $el['type'] === 'photo' ? $user->photo_path : $user->signature_path;
        $disk = Storage::disk('public');
        if (! $path || ! $disk->exists($path) || ! in_array($disk->mimeType($path), ['image/png', 'image/jpeg'], true)) {
            return null;
        }

        return $el['type'] === 'photo'
            ? PhotoMask::render($disk->get($path), $el['w'], $el['h'], $el['mask'], $el['radius'], $el['stroke'], $el['strokeWidth'])
            : PhotoMask::contain($disk->get($path), $el['w'], $el['h']);
    }

    /**
     * Intègre l'image dans le HTML sous forme de "data URI" (image encodée en base64).
     * Plus simple et plus sûr que de donner à DomPDF un chemin de fichier à lire.
     */
    /** Sert aussi aux images de décoration : même disque public, mêmes formats fiables (PNG/JPEG). */
    private function signatureDataUri(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        $disk = Storage::disk('public'); // la signature est stockée sur le disque public (Module 2)

        if (! $disk->exists($path)) {
            return null;
        }

        $mime = $disk->mimeType($path);

        // PNG et JPEG sont fiables dans DomPDF. Pour un autre format (WebP, SVG...),
        // on ignore la signature plutôt que de faire échouer tout le PDF.
        if (! in_array($mime, ['image/png', 'image/jpeg'], true)) {
            return null;
        }

        return 'data:'.$mime.';base64,'.base64_encode($disk->get($path));
    }

    /** Empreinte de tout ce qui influence le rendu : si l'un de ces éléments change, le PDF change. */
    private function fingerprint(Letter $letter): string
    {
        return substr(md5(json_encode([
            self::RENDER_VERSION,
            $letter->title,
            $letter->content,
            $letter->data,
            $letter->style,
            $letter->created_at?->toDateString(),
            $letter->template->layout,
            $letter->template->design,
            $letter->user->signature_path,
            $letter->user->photo_path,
        ], JSON_THROW_ON_ERROR)), 0, 16);
    }
}