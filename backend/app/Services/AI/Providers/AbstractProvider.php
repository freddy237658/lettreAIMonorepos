<?php

namespace App\Services\AI\Providers;

use App\Exceptions\AIProviderException;
use App\Services\AI\Contracts\AIProviderInterface;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Code commun à tous les fournisseurs : nom, client HTTP, traduction des
 * erreurs HTTP en AIProviderException. Les classes filles n'ont plus qu'à
 * construire leur requête et lire leur réponse.
 */
abstract class AbstractProvider implements AIProviderInterface
{
    public function __construct(
        protected readonly string $name,
        protected readonly array $config,
    ) {}

    public function name(): string
    {
        return $this->name;
    }

    /** Client HTTP de Laravel (basé sur Guzzle), avec des délais stricts. */
    protected function client(): PendingRequest
    {
        return Http::acceptJson()
            ->connectTimeout(5) // injoignable ? on le sait en 5 s, pas en 30
            ->timeout((int) config('ai.timeout', 30));
    }

    /** Transforme une réponse HTTP en erreur typée si elle n'est pas un succès. */
    protected function ensureOk(Response $response): void
    {
        if ($response->successful()) {
            return;
        }

        $status = $response->status();

        $reason = match (true) {
            $status === 429 => 'quota',                    // trop de requêtes / quota épuisé
            in_array($status, [401, 403], true) => 'auth', // clé invalide ou refusée
            $status >= 500 => 'unavailable',               // panne côté fournisseur
            default => 'invalid_response',                 // 400, 404 (modèle inconnu)...
        };

        // Extrait court du corps pour le diagnostic admin. La clé API n'y figure
        // jamais : on l'envoie dans un en-tête, pas dans l'URL.
        throw new AIProviderException(
            $this->name,
            $reason,
            "HTTP {$status} ".Str::limit($response->body(), 200)
        );
    }
}