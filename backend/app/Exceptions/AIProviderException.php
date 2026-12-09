<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Échec d'UN fournisseur précis. Exception INTERNE : elle est attrapée par
 * AIManager pour passer au fournisseur suivant, l'utilisateur ne la voit jamais.
 */
class AIProviderException extends RuntimeException
{
    /**
     * @param  string  $reason  quota | auth | unavailable | invalid_response
     */
    public function __construct(
        public readonly string $provider,
        public readonly string $reason,
        string $message = '',
    ) {
        parent::__construct($message !== '' ? $message : "{$provider} : {$reason}");
    }
}