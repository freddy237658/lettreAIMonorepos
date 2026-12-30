<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FaqResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'category' => $this->category,
            'question' => $this->question,
            'answer' => $this->answer,
            'position' => $this->position,
            'isPublished' => $this->is_published,
        ];
    }
}
