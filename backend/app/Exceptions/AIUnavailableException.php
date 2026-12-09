<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

/**
 * Tous les fournisseurs ont échoué (ou aucun n'est configuré).
 * La méthode render() dit à Laravel comment transformer CETTE exception
 * en réponse HTTP : pas besoin de try/catch dans le contrôleur.
 */
class AIUnavailableException extends RuntimeException
{
    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'message' => 'Le service de rédaction est momentanément indisponible. Réessayez dans un instant ; vos crédits n\'ont pas été débités.',
            'code' => 'ai_unavailable',
        ], 503);
    }
}