<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LetterVersionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'number' => $this->number,
            'label' => $this->label,
            'content' => $this->content,
            'createdAt' => $this->created_at->toIso8601String(),
        ];
    }
}