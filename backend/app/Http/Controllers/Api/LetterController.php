<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Letter\StoreLetterRequest;
use App\Http\Requests\Letter\UpdateLetterRequest;
use App\Http\Resources\LetterResource;
use App\Http\Resources\LetterVersionResource;
use App\Models\Letter;
use App\Models\Template;
use Illuminate\Http\Request;

class LetterController extends Controller
{
    /**
     * GET /api/letters — UNIQUEMENT les lettres de l'utilisateur CONNECTÉ.
     * On ne filtre jamais par user_id envoyé depuis le frontend (ce serait
     * une faille de sécurité) : on utilise TOUJOURS $request->user()->id,
     * donc l'id de la personne authentifiée par son token.
     */
    public function index(Request $request)
    {
        $query = $request->user()->letters()->with('template');

        // ?price=gratuit|premium — correspond aux filtres de History.tsx
        if ($price = $request->query('price')) {
            $query->whereHas('template', function ($q) use ($price) {
                $q->where('is_premium', $price === 'premium');
            });
        }

        $letters = $query->latest()->get();

        return LetterResource::collection($letters);
    }

    public function store(StoreLetterRequest $request)
    {
        // On retrouve le VRAI modèle (avec son id numérique) à partir
        // du slug envoyé par React.
        $template = Template::published()->where('slug', $request->template_id)->firstOrFail();

        // Même règle que pour la génération IA : le cadenas de l'interface n'est qu'un confort,
        // sans cette vérification un utilisateur gratuit pourrait enregistrer un modèle Premium.
        if ($template->is_premium && ! $request->user()->hasPremiumAccess()) {
            return response()->json([
                'message' => 'Ce modèle est réservé aux abonnés Premium.',
                'code' => 'premium_required',
            ], 403);
        }

        $letter = $request->user()->letters()->create([
            'template_id' => $template->id,
            'title' => $request->title,
            'data' => $request->data,
            'tone' => $request->tone ?? 'professionnel',
            'content' => $request->content,
            'style' => $request->style,
            'status' => 'genere',
        ]);

        // Chaque lettre démarre avec sa première version figée — c'est la
        // base de l'historique de versions (§5.7 du cahier des charges).
        $letter->versions()->create([
            'number' => 1,
            'label' => 'Version initiale',
            'content' => $letter->content,
            'created_at' => now(),
        ]);

        // On incrémente le compteur d'utilisation du modèle, affiché
        // dans le catalogue admin (templates.usage_count).
        $template->increment('usage_count');

        app(\App\Services\NotificationService::class)->notify($request->user(), 'success', 'Lettre enregistrée', "« {$letter->title} » est prête : modifiez-la ou téléchargez le PDF.", '/app/lettres/'.$letter->id);

        return new LetterResource($letter->load(['template', 'versions']));
    }

    public function show(Request $request, Letter $letter)
    {
        // authorize() lance automatiquement une erreur 403 si la Policy
        // (étape 1) refuse l'accès — on n'a pas besoin d'écrire le if nous-même.
        $this->authorize('view', $letter);

        return new LetterResource($letter->load(['template', 'versions']));
    }

    public function update(UpdateLetterRequest $request, Letter $letter)
    {
        $this->authorize('update', $letter);

        $contentChanged = $request->has('content') && $request->content !== $letter->content;

        $letter->update($request->validated());

        // On ne crée une nouvelle version QUE si le contenu a réellement changé
        // (évite de polluer l'historique si l'utilisateur modifie juste le titre).
        if ($contentChanged) {
            $nextNumber = $letter->versions()->max('number') + 1;

            $letter->versions()->create([
                'number' => $nextNumber,
                'label' => 'Modification manuelle',
                'content' => $letter->content,
                'created_at' => now(),
            ]);
        }

        return new LetterResource($letter->load(['template', 'versions']));
    }

    public function destroy(Request $request, Letter $letter)
    {
        $this->authorize('delete', $letter);

        // delete() déclenche un SOFT DELETE (grâce au trait SoftDeletes sur
        // le modèle Letter) : la ligne reste en base avec deleted_at rempli,
        // elle n'est juste plus renvoyée par les requêtes normales.
        $letter->delete();

        return response()->json(['message' => 'Lettre supprimée.']);
    }

    public function duplicate(Request $request, Letter $letter)
    {
        $this->authorize('view', $letter);

        $copy = $letter->replicate(); // clone toutes les colonnes SAUF la clé primaire
        $copy->title = $letter->title.' (copie)';
        $copy->user_id = $request->user()->id; // sécurité : la copie appartient toujours à l'utilisateur courant
        $copy->save();

        $copy->versions()->create([
            'number' => 1,
            'label' => 'Version initiale',
            'content' => $copy->content,
            'created_at' => now(),
        ]);

        return new LetterResource($copy->load(['template', 'versions']));
    }

    public function versions(Request $request, Letter $letter)
    {
        $this->authorize('view', $letter);

        return LetterVersionResource::collection(
            $letter->versions()->orderByDesc('number')->get()
        );
    }
}