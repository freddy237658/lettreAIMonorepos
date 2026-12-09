<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class InsufficientCreditsException extends RuntimeException
{
    public function __construct(
        public readonly int $balance,
        public readonly int $required,
    ) {
        parent::__construct('Crédits insuffisants.');
    }

    public function render(Request $request): JsonResponse
    {
        // 402 "Payment Required" : le code HTTP prévu pour "il faut payer/recharger".
        return response()->json([
            'message' => "Crédits insuffisants : cette action coûte {$this->required} crédit(s), il vous en reste {$this->balance}.",
            'code' => 'insufficient_credits',
        ], 402);
    }
}