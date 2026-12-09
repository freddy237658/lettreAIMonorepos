<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubscriptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'status' => $this->status,
            'billingCycle' => $this->billing_cycle,
            'startsAt' => $this->starts_at?->toIso8601String(),
            'endsAt' => $this->ends_at?->toIso8601String(),
            'cancelledAt' => $this->cancelled_at?->toIso8601String(),
            // Se renouvelle-t-il ? Oui tant qu'il est actif et n'a pas été résilié.
            'autoRenew' => $this->status === 'actif' && $this->cancelled_at === null,
        ];
    }
}