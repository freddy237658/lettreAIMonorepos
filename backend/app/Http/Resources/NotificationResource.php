<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NotificationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'text' => $this->text,
            'link' => $this->link,
            'read' => (bool) $this->read,
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
