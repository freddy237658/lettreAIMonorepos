<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

/**
 * Webhook refusé : signature fausse, trop ancien, corps illisible.
 * Le message précis reste dans les logs (utile pour vous) ; l'appelant, lui, ne reçoit
 * qu'un « rejeté » générique, pour ne rien apprendre à un attaquant.
 */
class InvalidWebhookException extends RuntimeException
{
    public function render(Request $request): JsonResponse
    {
        return response()->json(['message' => 'Webhook rejeté.'], 401);
    }
}