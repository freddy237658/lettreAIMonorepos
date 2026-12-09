<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->reference, // la référence sert d'identifiant public
            'kind' => $this->kind,
            'label' => $this->label,
            'amount' => $this->amount,    // plus petite unité (centimes pour l'euro)
            'currency' => $this->currency,
            'amountDisplay' => self::display($this->amount, $this->currency), // "6 500 FCFA", "9,99 €"
            'method' => $this->method,
            'status' => $this->status,    // en_attente | paye | echoue | rembourse
            'checkoutUrl' => $this->checkout_url,
            'instructions' => $this->instructions,
            'failureReason' => $this->failure_reason,
            'plan' => $this->plan?->code,
            'billingCycle' => $this->billing_cycle,
            'credits' => $this->credits,
            'createdAt' => $this->created_at?->toIso8601String(),
            'paidAt' => $this->paid_at?->toIso8601String(),
        ];
    }

    /** Montant lisible. Espace insécable (\u{00A0}) : "6 500" ne se coupe pas en fin de ligne. */
    public static function display(int $amount, string $currency): string
    {
        $nbsp = "\u{00A0}";

        return $currency === 'EUR'
            ? number_format($amount / 100, 2, ',', $nbsp).$nbsp.'€'
            : number_format($amount, 0, ',', $nbsp).$nbsp.'FCFA';
    }
}