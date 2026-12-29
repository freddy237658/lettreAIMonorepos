<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\Templates\DesignSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DesignAssetController extends Controller
{
    /**
     * POST /api/admin/design-assets (multipart, champ "image")
     *
     * Uniquement PNG et JPEG : ce sont les deux formats que DomPDF place de façon fiable.
     * Le SVG est refusé exprès (il peut contenir du script) et le WebP n'est pas géré par DomPDF.
     * Le nom du fichier est généré par nos soins : on ne réutilise jamais le nom envoyé par le client.
     */
    public function store(Request $request)
    {
        $request->validate([
            'image' => ['required', 'file', 'mimes:png,jpg,jpeg', 'max:2048'],
        ]);

        $file = $request->file('image');
        $ext = $file->guessExtension() === 'png' ? 'png' : 'jpg';
        $name = Str::random(24).'.'.$ext;

        $src = $file->storeAs(DesignSanitizer::ASSET_DIR, $name, 'public');

        return response()->json([
            'src' => $src,
            'url' => Storage::disk('public')->url($src),
        ], 201);
    }
}
