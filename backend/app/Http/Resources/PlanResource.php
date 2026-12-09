<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->code, // "premium" : le frontend raisonne par code, comme pour les catégories
            'name' => $this->name,
            'priceXAF' => $this->price_xaf,
            'priceEUR' => round($this->price_eur / 100, 2), // centimes en base, euros dans l'API
            'monthlyCredits' => $this->monthly_credits,      // null = illimité
            'unlimited' => $this->monthly_credits === null,
            'features' => $this->features ?? [],
            'highlight' => $this->is_highlighted,
            'annualDiscountPercent' => (int) round(config('billing.annual_discount') * 100),
        ];
    }
}