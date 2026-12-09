<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCategoryRequest;
use App\Http\Requests\Admin\UpdateCategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function store(StoreCategoryRequest $request)
    {
        $data = $request->validated();

        // Str::slug() transforme "Scolaire & Universitaire" en
        // "scolaire-universitaire" automatiquement — l'admin n'a jamais
        // à saisir le slug lui-même, on l'écrit avec son prénom... pardon,
        // avec son NOM à chaque fois. :)
        $data['slug'] = Str::slug($request->name);

        $category = Category::create($data);

        return new CategoryResource($category);
    }

    public function update(UpdateCategoryRequest $request, Category $category)
    {
        $data = $request->validated();

        if (isset($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        $category->update($data);

        return new CategoryResource($category);
    }

    public function destroy(Category $category)
    {
        // cascadeOnDelete() posé dans la migration letter_types supprimera
        // automatiquement ses letter_types ET leurs templates associés.
        // C'est une suppression DÉFINITIVE (categories n'a pas de soft delete) :
        // on pourrait ajouter une confirmation forte côté frontend pour ça.
        $category->delete();

        return response()->json(['message' => 'Catégorie supprimée.']);
    }
}