<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AiLogResource;
use App\Models\AiGeneration;
use App\Services\AI\AIManager;

class AiSupervisionController extends Controller
{
    public function __construct(private readonly AIManager $ai) {}

    /**
     * État de chaque fournisseur, au format attendu par AIProviderStatus côté React.
     * Tout est calculé depuis ai_generations (la source de vérité) : la table
     * ai_usage (agrégats quotidiens) sera alimentée plus tard par une tâche planifiée.
     */
    public function providers()
    {
        // UNE requête d'agrégation pour tous les fournisseurs (au lieu d'une par fournisseur).
        $stats = AiGeneration::query()
            ->whereDate('created_at', today())
            ->selectRaw("provider, COUNT(*) AS calls, AVG(CASE WHEN status <> 'erreur' THEN latency_ms END) AS avg_latency")
            ->groupBy('provider')
            ->get()
            ->keyBy('provider');

        $rows = [];

        foreach ($this->ai->providerNames() as $name) {
            $provider = $this->ai->provider($name);

            // Le faux fournisseur n'a rien à faire dans l'écran quand il est désactivé.
            if ($name === 'fake' && ! $provider->isConfigured()) {
                continue;
            }

            $stat = $stats->get($name);
            $calls = (int) ($stat->calls ?? 0);

            // Dernière tentative : sert à déduire l'état actuel. Une requête par fournisseur
            // reste acceptable ici car il n'y en a que 5 (contrairement au piège N+1 sur les utilisateurs).
            $last = AiGeneration::where('provider', $name)->latest('id')->first();

            $status = 'ok';
            if (! $provider->isConfigured()) {
                $status = 'indisponible';
            } elseif ($last && $last->status === 'erreur') {
                $status = str_starts_with((string) $last->error_message, '[quota]') ? 'quota' : 'indisponible';
            }

            $limit = config("ai.providers.{$name}.daily_limit");

            $rows[] = [
                'name' => config("ai.providers.{$name}.label", $name),
                'status' => $status,
                'latencyMs' => (int) round($stat->avg_latency ?? 0),
                // Estimation par rapport au plafond que VOUS avez fixé dans .env, pas le quota réel du fournisseur.
                'usagePercent' => $limit ? min(100, (int) round($calls / $limit * 100)) : 0,
                'callsToday' => $calls,
            ];
        }

        return response()->json(['data' => $rows]);
    }

    /** Journal des 50 derniers appels, paginé. */
    public function logs()
    {
        return AiLogResource::collection(
            AiGeneration::with('user:id,email')->latest('id')->paginate(50)
        );
    }
}