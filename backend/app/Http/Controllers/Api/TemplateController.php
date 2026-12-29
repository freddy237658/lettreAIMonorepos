<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TemplateResource;
use App\Models\Template;
use Illuminate\Http\Request;

class TemplateController extends Controller
{
    /**
     * GET /api/templates?category=emploi&price=premium&search=motivation
     * Correspond exactement aux filtres de Catalog.tsx côté frontend.
     */
    public function index(Request $request)
    {
        // published() = actif ET publié : les brouillons restent invisibles pour les utilisateurs.
        $query = Template::query()
            ->published()
            // with() précharge la chaîne template → letterType → category
            // en 1 requête SQL groupée (évite le problème N+1 vu au Module 2).
            ->with('letterType.category');

        if ($category = $request->query('category')) {
            // whereHas filtre les templates dont la catégorie liée a ce slug,
            // sans avoir à faire de JOIN manuel.
            $query->whereHas('letterType.category', fn ($q) => $q->where('slug', $category));
        }

        if ($price = $request->query('price')) {
            if ($price === 'gratuit') {
                $query->where('is_premium', false);
            } elseif ($price === 'premium') {
                $query->where('is_premium', true);
            }
        }

        if ($search = $request->query('search')) {
            $query->where('name', 'like', "%{$search}%");
        }

        $templates = $query->orderByDesc('is_popular')->orderBy('name')->get();

        return TemplateResource::collection($templates);
    }

    /**
     * GET /api/templates/{template:slug} — renvoie le détail COMPLET,
     * y compris les champs dynamiques (contrairement à index() qui liste
     * juste les cartes du catalogue sans le détail du formulaire).
     */
    public function show(Template $template)
    {
        // Un brouillon n'existe pas pour le public : 404 (l'admin passe par /api/admin/templates/{slug}).
        abort_unless($template->isPublished(), 404);

        $template->load(['letterType.category', 'fields']);

        return new TemplateResource($template);
    }
}