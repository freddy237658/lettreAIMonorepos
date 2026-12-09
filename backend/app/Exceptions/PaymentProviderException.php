<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

/** Le prestataire est injoignable ou refuse la demande. 502 = « la passerelle en amont a échoué ». */
class PaymentProviderException extends RuntimeException
{
    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'message' => "Le prestataire de paiement est momentanément indisponible. Aucun montant n'a été débité.",
            'code' => 'payment_provider_unavailable',
        ], 502);
    }
}