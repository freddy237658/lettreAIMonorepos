<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class TemplateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,

            // letterType->category : on traverse les 2 niveaux cachés pour
            // ne renvoyer QUE le slug de la catégorie — le frontend n'a jamais
            // besoin de savoir que 'letter_types' existe.
            'categoryId' => $this->letterType->category->slug,

            'layout' => $this->layout,
            'design' => $this->designWithUrls(),
            'status' => $this->status,
            'isActive' => (bool) $this->is_active,
            'publishedAt' => $this->published_at?->toIso8601String(),
            'isPremium' => $this->is_premium,
            'isPopular' => $this->is_popular,
            'rating' => (float) $this->rating,
            'ratingCount' => $this->rating_count,
            'previewUrl' => $this->preview_path ? Storage::disk('public')->url($this->preview_path) : null,

            // mergeWhen : ajoute ces clés SEULEMENT si la relation 'fields' a
            // été chargée par le contrôleur — sur la liste du catalogue (où on
            // n'a pas besoin du détail des champs), elle ne sera pas incluse,
            // ce qui allège la réponse JSON. Sur la page de détail, si.
            $this->mergeWhen($this->relationLoaded('fields'), [
                'fields' => TemplateFieldResource::collection($this->fields),
            ]),
        ];
    }

    /**
     * Le design est stocké avec des chemins d'images relatifs (« template-assets/xxx.png »).
     * Le navigateur a besoin d'une URL complète : on l'ajoute ici, à la volée, sans la stocker.
     */
    private function designWithUrls(): ?array
    {
        $design = $this->design;

        if (! is_array($design) || empty($design['elements'])) {
            return $design;
        }

        $design['elements'] = array_map(function (array $el) {
            if (($el['type'] ?? null) === 'image' && ! empty($el['src'])) {
                $el['url'] = Storage::disk('public')->url($el['src']);
            }

            return $el;
        }, $design['elements']);

        return $design;
    }
}
