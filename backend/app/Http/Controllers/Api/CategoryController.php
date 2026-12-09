<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;

class CategoryController extends Controller
{
    /**
     * GET /api/categories — accessible à tout le monde (visiteur inclus),
     * d'où l'absence de middleware auth sur cette route.
     */
    public function index()
    {
        $categories = Category::where('is_active', true)
            // withCount('letterTypes.templates') n'existe pas directement
            // (on ne peut pas "traverser" 2 relations en un withCount simple),
            // donc on compte via une sous-requête sur les modèles liés :
            ->withCount(['letterTypes as templates_count' => function ($query) {
                $query->withCount('templates');
            }])
            ->orderBy('position')
            ->get();

        return CategoryResource::collection($categories);
    }

    /**
     * GET /api/categories/{category:slug} — le ":slug" dans la route (étape 6)
     * dit à Laravel de chercher la catégorie par sa colonne 'slug' plutôt
     * que par son id, directement depuis l'URL (route-model binding).
     */
    public function show(Category $category)
    {
        return new CategoryResource($category);
    }
}