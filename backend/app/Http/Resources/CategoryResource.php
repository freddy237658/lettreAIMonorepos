<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->slug, // le frontend utilise le SLUG dans ses URLs (/categories/emploi),
                                   // pas l'id numérique — on l'expose donc comme "id" côté React
                                   // pour coller exactement à vos types TypeScript existants.
            'name' => $this->name,
            'icon' => $this->icon,
            'description' => $this->description,
            // Les modèles de cette catégorie sont-ils payants par défaut ? (l'éditeur pré-coche « Premium »)
            'defaultPremium' => (bool) $this->default_premium,

            // whenLoaded : n'inclut 'templatesCount' QUE si le contrôleur a
            // explicitement demandé ce calcul (withCount) — évite une requête
            // SQL inutile quand on n'affiche qu'une simple liste de catégories.
            'templatesCount' => $this->when(
                isset($this->templates_count),
                fn () => $this->templates_count
            ),
        ];
    }
}