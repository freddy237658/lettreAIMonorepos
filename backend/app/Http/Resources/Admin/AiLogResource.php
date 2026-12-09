<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AiLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'task' => $this->task,
            // Libellé lisible ("Groq") plutôt que la clé technique ("groq").
            'provider' => config("ai.providers.{$this->provider}.label", $this->provider),
            'status' => $this->status,
            'latencyMs' => $this->latency_ms,
            'userEmail' => $this->user?->email, // "?->" : null si l'utilisateur a été supprimé
            'createdAt' => $this->created_at->toIso8601String(),
            'error' => $this->error_message, // visible des seuls admins (route protégée)
        ];
    }
}