<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TemplateFieldResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            // NOUVEAU : l'id du champ — l'administration en a besoin pour modifier / supprimer un champ précis.
            'id' => $this->id,
            'name' => $this->name,
            'label' => $this->label,
            'type' => $this->type,
            'required' => $this->required,
            'placeholder' => $this->placeholder,
            'options' => $this->options,
            'half' => $this->half_width,
        ];
    }
}
