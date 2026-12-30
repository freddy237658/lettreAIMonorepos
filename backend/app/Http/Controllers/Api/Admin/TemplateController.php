<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTemplateRequest;
use App\Http\Requests\Admin\UpdateTemplateRequest;
use App\Http\Resources\TemplateResource;
use App\Models\Category;
use App\Models\LetterType;
use App\Models\Template;
use App\Services\Templates\DesignSanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

    /** Charge tout ce dont TemplateResource a besoin (une seule fois, partout). */
    private function respond(Template $template, int $status = 200): JsonResponse
    {
        $template->load('letterType.category', 'fields');

        return (new TemplateResource($template))->response()->setStatusCode($status);
    }

    /**
     * GET /api/admin/templates?status=draft&category=emploi&search=...
     * Contrairement au catalogue public, l'admin voit TOUS les modèles : brouillons et archivés compris.
     */
    public function index(Request $request)
    {
        $query = Template::query()->with('letterType.category');

        if (in_array($request->query('status'), [Template::STATUS_DRAFT, Template::STATUS_PUBLISHED], true)) {
            $query->where('status', $request->query('status'));
        }

        if ($category = $request->query('category')) {
            $query->whereHas('letterType.category', fn ($q) => $q->where('slug', $category));
        }

        if ($search = $request->query('search')) {
            $query->where('name', 'like', '%'.$search.'%');
        }

        return TemplateResource::collection($query->orderByDesc('updated_at')->get());
    }

    /** GET /api/admin/templates/{slug} — détail complet (design + champs), même pour un brouillon. */
    public function show(Template $template)
    {
        return $this->respond($template);
    }

    /**
     * POST /api/admin/templates — crée un modèle EN BROUILLON.
     * Il n'apparaît dans le catalogue qu'après POST /templates/{slug}/publish.
     */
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
            'design' => $request->has('design') ? DesignSanitizer::sanitize($request->input('design')) : null,
            // Si l'admin ne précise rien, la catégorie décide (« catégorie payante par défaut »).
            'is_premium' => $request->has('is_premium') ? $request->boolean('is_premium') : (bool) $category->default_premium,
            'is_popular' => $request->boolean('is_popular'),
            'status' => Template::STATUS_DRAFT,
        ]);

        return $this->respond($template, 201);
    }

    public function update(UpdateTemplateRequest $request, Template $template)
    {
        $data = $request->validated();

        if (isset($data['category'])) {
            $category = Category::where('slug', $data['category'])->firstOrFail();
            $data['letter_type_id'] = $this->resolveDefaultLetterType($category)->id;
            unset($data['category']);
        }

        if (array_key_exists('design', $data)) {
            $data['design'] = $data['design'] === null ? null : DesignSanitizer::sanitize($data['design']);
        }

        $template->update($data);

        return $this->respond($template);
    }

    /** PUT /api/admin/templates/{slug}/design — enregistre uniquement le design (appelé par l'éditeur). */
    public function updateDesign(Request $request, Template $template)
    {
        $request->validate(['design' => ['required', 'array']]);

        // Le sanitizer ne « refuse » rien : il renvoie une version propre. L'éditeur reçoit
        // le résultat et peut ainsi afficher exactement ce qui sera enregistré.
        $template->update(['design' => DesignSanitizer::sanitize($request->input('design'))]);

        return $this->respond($template);
    }

    /**
     * POST /api/admin/templates/{slug}/publish
     * Un modèle ne peut être publié que s'il est exploitable : au moins un champ à remplir
     * (sinon l'utilisateur n'a rien à saisir).
     */
    public function publish(Template $template)
    {
        $template->loadCount('fields');

        $problems = [];
        if ($template->fields_count < 1) {
            $problems[] = 'Ajoutez au moins un champ de formulaire (nom, objet, etc.).';
        }

        if ($problems) {
            return response()->json([
                'message' => 'Ce modèle ne peut pas encore être publié.',
                'errors' => ['publish' => $problems],
            ], 422);
        }

        $firstPublication = $template->published_at === null;

        $template->update([
            'status' => Template::STATUS_PUBLISHED,
            'published_at' => now(),
            'is_active' => true,
        ]);

        // Annonce uniquement la PREMIÈRE publication (pas de spam si on dépublie puis republie).
        if ($firstPublication) {
            app(\App\Services\NotificationService::class)->broadcast('template', 'Nouveau modèle disponible', "« {$template->name} » vient d'être ajouté au catalogue.", 'all', '/modeles/'.$template->slug);
        }

        return $this->respond($template);
    }

    /** POST /api/admin/templates/{slug}/unpublish — retire le modèle du catalogue (les lettres déjà créées restent valides). */
    public function unpublish(Template $template)
    {
        $template->update(['status' => Template::STATUS_DRAFT]);

        return $this->respond($template);
    }

    /** POST /api/admin/templates/{slug}/duplicate — copie en brouillon (modèle de départ pour une variante). */
    public function duplicate(Template $template)
    {
        $template->load('fields');

        $copy = $template->replicate(['usage_count', 'rating', 'rating_count', 'published_at', 'preview_path']);
        $copy->name = mb_substr($template->name, 0, 140).' (copie)';
        $copy->slug = Str::slug($template->name).'-'.Str::lower(Str::random(4));
        $copy->status = Template::STATUS_DRAFT;
        $copy->is_popular = false;
        $copy->save();

        foreach ($template->fields as $field) {
            $copy->fields()->create($field->only([
                'name', 'label', 'type', 'required', 'placeholder', 'options', 'half_width', 'position',
            ]));
        }

        return $this->respond($copy, 201);
    }

    public function destroy(Template $template)
    {
        $template->delete();

        return response()->json(['message' => 'Modèle supprimé.']);
    }
}
