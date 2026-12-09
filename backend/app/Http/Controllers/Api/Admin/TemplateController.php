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
    /** Retrouve (ou crée) le "type de lettre" générique d'une catégorie : l'admin n'a jamais à le gérer. */
    private function resolveDefaultLetterType(Category $category): LetterType
    {
        return LetterType::firstOrCreate(
            ['category_id' => $category->id, 'slug' => $category->slug.'-general'],
            ['name' => $category->name, 'position' => 0]
        );
    }

    public function store(StoreTemplateRequest $request)
    {
        $category = Category::where('slug', $request->input('category'))->firstOrFail();
        $letterType = $this->resolveDefaultLetterType($category);

        $template = Template::create([
            'letter_type_id' => $letterType->id,
            'name' => $request->name,
            'slug' => Str::slug($request->name).'-'.Str::lower(Str::random(4)),
            'description' => $request->description,
            'layout' => $request->layout ?? 'classic',
            'design' => $request->design,
            'is_premium' => $request->boolean('is_premium'),
            'is_popular' => $request->boolean('is_popular'),
        ]);

        return new TemplateResource($template->load('letterType.category', 'fields'));
    }

    public function update(UpdateTemplateRequest $request, Template $template)
    {
        $data = $request->validated();

        if (isset($data['category'])) {
            $category = Category::where('slug', $data['category'])->firstOrFail();
            $data['letter_type_id'] = $this->resolveDefaultLetterType($category)->id;
            unset($data['category']);
        }

        $template->update($data);

        return new TemplateResource($template->load('letterType.category', 'fields'));
    }

    public function destroy(Template $template)
    {
        $template->delete();

        return response()->json(['message' => 'Modèle supprimé.']);
    }
}
