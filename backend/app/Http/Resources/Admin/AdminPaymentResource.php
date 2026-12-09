<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\PaymentResource;
use Illuminate\Http\Request;

class AdminPaymentResource extends PaymentResource
{
    public function toArray(Request $request): array
    {
        return array_merge(parent::toArray($request), [
            // whenLoaded : présent seulement si le contrôleur a chargé la relation (évite des requêtes en trop).
            'user' => $this->whenLoaded('user', fn () => [
                'id' => (string) $this->user->id,
                'name' => trim($this->user->first_name.' '.$this->user->name),
                'email' => $this->user->email,
            ]),
            'provider' => $this->provider,
            'providerReference' => $this->provider_reference,
            // Le journal des webhooks reçus pour ce paiement : indispensable pour comprendre un litige.
            'webhookEvents' => $this->whenLoaded('webhookEvents', fn () => $this->webhookEvents->map(fn ($e) => [
                'id' => (string) $e->id,
                'eventType' => $e->event_type,
                'status' => $e->status,
                'errorMessage' => $e->error_message,
                'createdAt' => $e->created_at?->toIso8601String(),
            ])->values()),
        ]);
    }
}