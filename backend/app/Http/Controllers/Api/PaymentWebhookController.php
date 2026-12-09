<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Payments\PaymentService;
use Illuminate\Http\Request;

/**
 * POST /api/webhooks/payments/{provider} : appelé par le PRESTATAIRE, pas par un utilisateur.
 * Aucun jeton Sanctum : l'authentification, c'est la signature, vérifiée dans le service.
 * Contrôleur "invokable" : une seule action, donc une seule méthode __invoke.
 */
class PaymentWebhookController extends Controller
{
    public function __invoke(Request $request, string $provider, PaymentService $payments)
    {
        $outcome = $payments->handleWebhook($provider, $request);

        return response()->json(['received' => true, 'outcome' => $outcome]);
    }
}