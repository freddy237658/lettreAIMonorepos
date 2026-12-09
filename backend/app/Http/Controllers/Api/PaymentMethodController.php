<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Payments\PaymentManager;

class PaymentMethodController extends Controller
{
    /** GET /api/payment-methods : alimente la fenêtre « Paiement sécurisé » du frontend. */
    public function methods(PaymentManager $payments)
    {
        $methods = collect($payments->availableMethods())
            ->map(fn ($m, $id) => ['id' => $id, 'label' => $m['label'], 'currencies' => $m['currencies'], 'requiresPhone' => $m['requires_phone']])
            ->values();

        return response()->json(['data' => $methods]);
    }

    /** GET /api/credit-packs */
    public function packs()
    {
        $packs = collect(config('billing.credit_packs'))
            ->map(fn ($p, $id) => ['id' => $id, 'credits' => $p['credits'], 'priceXAF' => $p['price_xaf'], 'priceEUR' => round($p['price_eur'] / 100, 2)])
            ->values();

        return response()->json(['data' => $packs]);
    }
}