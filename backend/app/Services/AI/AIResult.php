<?php

namespace App\Services\AI;

/**
 * Petit objet "valeur" : ce que AIManager renvoie au contrôleur.
 * "readonly" = ses propriétés ne peuvent plus être modifiées après création,
 * ce qui évite toute modification accidentelle en cours de route.
 */
final readonly class AIResult
{
    public function __construct(
        public string $content,
        public string $provider,
        public int $latencyMs,
        public int $creditsUsed,
    ) {}
}