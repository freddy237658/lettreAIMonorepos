<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Letter;
use App\Services\Pdf\LetterPdfService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LetterPdfController extends Controller
{
    public function __construct(private readonly LetterPdfService $pdf) {}

    /**
     * GET /api/letters/{letter}/pdf          → télécharge le fichier
     * GET /api/letters/{letter}/pdf?inline=1 → l'affiche dans le navigateur (aperçu / impression)
     */
    public function show(Request $request, Letter $letter)
    {
        // Même Policy que pour consulter la lettre : propriétaire ou admin.
        $this->authorize('view', $letter);

        $path = $this->pdf->pathFor($letter);

        // Str::slug : "Candidature développeur" devient "candidature-developpeur" (nom de fichier sûr).
        $filename = (Str::slug($letter->title) ?: 'lettre').'.pdf';

        // no-store : interdit au navigateur et aux proxys de garder une copie du document.
        $headers = ['Cache-Control' => 'private, no-store'];
        $disk = Storage::disk('local');

        return $request->boolean('inline')
            ? $disk->response($path, $filename, $headers, 'inline')
            : $disk->download($path, $filename, $headers);
    }
}