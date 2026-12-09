<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTemplateRequest;
use App\Http\Requests\Admin\UpdateTemplateRequest;
use App\Http\Resources\TemplateResource;
use App\Models\Category;
use App\Models\LetterType;
use App\Models\Template;
use Illuminate\Support\Str;

class TemplateController extends Controller
{
    /**
     * Le cœur de la décision d'architecture expliquée en intro :
     * retrouve (ou crée) le letter_type "générique" d'une catégorie,
     * pour que l'admin n'ait JAMAIS à gérer ce concept directement.
     */
    private function resolveDefaultLetterType(Category $category): LetterType
    {
        return LetterType::firstOrCreate(
            ['category_id' => $category->id, 'slug' => $category->slug.'-general'],
            ['name' => $category->name, 'position' => 0]
        );
    }

    public function store(StoreTemplateRequest $request)
    {
        $category = Category::findOrFail($request->category_id);
        $letterType = $this->resolveDefaultLetterType($category);

        $template = Template::create([
            'letter_type_id' => $letterType->id,
            'name' => $request->name,
            'slug' => Str::slug($request->name).'-'.Str::random(4), // suffixe aléatoire pour garantir l'unicité même avec 2 modèles de même nom
            'description' => $request->description,
            'layout' => $request->layout ?? 'classic',
            'design' => $request->design,
            'is_premium' => $request->boolean('is_premium'),
            'is_popular' => $request->boolean('is_popular'),
        ]);

        return new TemplateResource($template->load('letterType.category'));
    }

    public function update(UpdateTemplateRequest $request, Template $template)
    {
        $data = $request->validated();

        // Si l'admin change la catégorie du modèle, on recalcule son letter_type.
        if (isset($data['category_id'])) {
            $category = Category::findOrFail($data['category_id']);
            $data['letter_type_id'] = $this->resolveDefaultLetterType($category)->id;
            unset($data['category_id']); // cette colonne n'existe pas sur `templates`, inutile de la passer à update()
        }

        $template->update($data);

        return new TemplateResource($template->load('letterType.category'));
    }

    public function destroy(Template $template)
    {
        // onDelete('restrict') sur letters.template_id (migration du Module 4
        // à venir) empêchera la suppression d'un modèle déjà utilisé par
        // des lettres existantes — Laravel renverra une erreur SQL claire
        // dans ce cas, qu'on pourra intercepter proprement plus tard.
        $template->delete();

        return response()->json(['message' => 'Modèle supprimé.']);
    }
}