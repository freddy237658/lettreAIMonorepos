<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TemplateFieldResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'label' => $this->label,
            'type' => $this->type,
            'required' => $this->required,
            'placeholder' => $this->placeholder,
            'options' => $this->options,
            // half_width (snake_case, convention PHP) → half (camelCase light,
            // convention du TemplateField TypeScript déjà écrit côté frontend).
            'half' => $this->half_width,
            
        ];
    }
}
