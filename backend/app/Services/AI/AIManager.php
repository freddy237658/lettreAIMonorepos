<?php

namespace App\Services\AI;

use App\Exceptions\AIProviderException;
use App\Exceptions\AIUnavailableException;
use App\Models\AiGeneration;
use App\Models\User;
use App\Services\AI\Contracts\AIProviderInterface;
use App\Services\AI\Providers\FakeProvider;
use App\Services\AI\Providers\GeminiProvider;
use App\Services\AI\Providers\OpenAICompatibleProvider;
use App\Services\CreditService;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Throwable;

/**
 * Le chef d'orchestre : réserve les crédits, essaie les fournisseurs un par un
 * (fallback), journalise chaque tentative, rembourse si tout échoue.
 */
class AIManager
{
    /** Cache des fournisseurs déjà construits (un seul objet par fournisseur). */
    private array $instances = [];

    // CreditService est injecté automatiquement par Laravel (injection de dépendances) :
    // il lit le type demandé dans le constructeur et construit l'objet pour nous.
    public function __construct(private readonly CreditService $credits) {}

    public function run(
        User $user,
        string $task,
        string $system,
        string $prompt,
        array $options = [],
        ?int $letterId = null,
    ): AIResult {
        $providers = $this->chainFor($task);

        // Aucun fournisseur utilisable : on s'arrête AVANT de toucher aux crédits.
        if ($providers === []) {
            Log::error("IA : aucun fournisseur configuré pour la tâche « {$task} ». Vérifiez les clés dans .env.");
            throw new AIUnavailableException();
        }

        $cost = $this->credits->costFor($task);
        $reference = 'ai:'.Str::uuid(); // identifiant unique de CETTE demande

        // 1) On RÉSERVE les crédits avant l'appel (peut lever InsufficientCreditsException).
        $charged = $this->credits->charge($user, $cost, "IA : {$task}", $reference);

        try {
            $failures = 0;

            // 2) On parcourt la chaîne : le premier qui répond gagne.
            foreach ($providers as $provider) {
                $started = microtime(true);

                try {
                    // "$options + [...]" fusionne les tableaux (les clés de gauche l'emportent).
                    $text = $provider->generate($prompt, $options + ['system' => $system]);
                    $latency = (int) round((microtime(true) - $started) * 1000);

                    // 'fallback' = on a réussi, mais seulement après au moins un échec.
                    $this->recordAttempt($user, $letterId, $task, $provider->name(),
                        $failures === 0 ? 'succes' : 'fallback', $latency, $charged);

                    return new AIResult($this->cleanOutput($text), $provider->name(), $latency, $charged);
                } catch (AIProviderException $e) {
                    $latency = (int) round((microtime(true) - $started) * 1000);

                    // Le motif entre crochets sert à la page admin ("[quota]" => jauge orange).
                    $this->recordAttempt($user, $letterId, $task, $provider->name(),
                        'erreur', $latency, 0, "[{$e->reason}] {$e->getMessage()}");

                    $failures++; // on continue avec le fournisseur suivant
                }
            }
        } catch (Throwable $e) {
            // Bug inattendu (pas un simple échec de fournisseur) : on rend les crédits
            // puis on relance l'erreur pour qu'elle soit journalisée normalement.
            $this->credits->refund($user, $charged, "Remboursement IA : {$task}", $reference.':refund');
            throw $e;
        }

        // 3) Tous les fournisseurs ont échoué : remboursement intégral.
        $this->credits->refund($user, $charged, "Remboursement IA : {$task}", $reference.':refund');

        throw new AIUnavailableException();
    }

    public function provider(string $name): AIProviderInterface
    {
        // "??=" : construit l'objet seulement s'il n'existe pas encore dans le cache.
        return $this->instances[$name] ??= $this->makeProvider($name);
    }

    /** Noms de tous les fournisseurs déclarés dans config/ai.php (page admin). */
    public function providerNames(): array
    {
        return array_keys(config('ai.providers'));
    }

    /** Fournisseurs utilisables pour une tâche, dans l'ordre de la chaîne. */
    private function chainFor(string $task): array
    {
        // Ordre spécifique à la tâche s'il existe, sinon ordre par défaut (routage par tâche, §10).
        $names = config("ai.chains.{$task}") ?? config('ai.chains.default', []);

        $providers = [];
        foreach ($names as $name) {
            if (! config("ai.providers.{$name}")) {
                continue; // nom inconnu dans AI_PROVIDER_ORDER (faute de frappe)
            }

            $provider = $this->provider($name);

            if ($provider->isConfigured()) {
                $providers[] = $provider;
            }
        }

        return $providers;
    }

    private function makeProvider(string $name): AIProviderInterface
    {
        $config = config("ai.providers.{$name}");

        return match ($config['driver'] ?? null) {
            'openai' => new OpenAICompatibleProvider($name, $config),
            'gemini' => new GeminiProvider($name, $config),
            'fake' => new FakeProvider($name, $config),
            default => throw new InvalidArgumentException("Pilote IA inconnu pour « {$name} »."),
        };
    }

    /**
     * Écrit une ligne dans ai_generations. On ne stocke PAS le texte des lettres
     * (données personnelles, §11) : uniquement des métadonnées.
     */
    private function recordAttempt(
        User $user,
        ?int $letterId,
        string $task,
        string $provider,
        string $status,
        int $latencyMs,
        int $creditsUsed,
        ?string $error = null,
    ): void {
        AiGeneration::create([
            'user_id' => $user->id,
            'letter_id' => $letterId,
            'task' => $task,
            'provider' => $provider,
            'status' => $status,
            'latency_ms' => $latencyMs,
            'credits_used' => $creditsUsed,
            'error_message' => $error,
        ]);
    }

    /** Certains modèles entourent leur réponse de ``` malgré la consigne : on les retire. */
    private function cleanOutput(string $text): string
    {
        $text = trim($text);
        $text = preg_replace('/^```[a-zA-Z]*\R|\R```$/', '', $text) ?? $text;

        return trim($text);
    }
}