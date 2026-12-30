<?php

/*
|--------------------------------------------------------------------------
| Configuration du service IA (Module 5)
|--------------------------------------------------------------------------
| RÈGLE D'OR : env() ne s'utilise QUE dans les fichiers de config/.
| En production, `php artisan config:cache` fige la configuration et Laravel
| ne relit plus le fichier .env : un env() appelé ailleurs renverrait null.
| Tout le reste du code lit donc config('ai.xxx'), jamais env('XXX').
*/

return [

    // Ordre d'essai des fournisseurs (§10 : chaîne de fallback).
    // Seuls les fournisseurs "configurés" (clé API présente) sont réellement essayés.
    // On peut surcharger l'ordre pour une tâche précise, par exemple :
    //   'correct' => ['groq', 'gemini'],
    'chains' => [
        'default' => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('AI_PROVIDER_ORDER', 'groq,gemini,mistral,openrouter,ollama'))
        ))),
    ],

    // Délai maximum (en secondes) accordé à UN fournisseur avant de passer au suivant.
    'timeout' => (int) env('AI_TIMEOUT', 30),

    // Coût en crédits de chaque opération (§5.8).
    // Modifiable par l'administration plus tard (Module 7) ; en config pour l'instant.
    'credit_costs' => [
        'generate' => 1,
        'rewrite' => 1,
        'correct' => 1,
        'shorten' => 1,
        'expand' => 1,
    ],

    'providers' => [

        // "driver" = quelle classe PHP sait parler à ce fournisseur.
        'groq' => [
            'label' => 'Groq',
            'driver' => 'openai',
            'base_url' => 'https://api.groq.com/openai/v1',
            'api_key' => env('GROQ_API_KEY'),
            // llama-3.3-70b-versatile a été ARRÊTÉ par Groq le 16/08/2026 : remplacé par gpt-oss-120b.
            'model' => env('GROQ_MODEL', 'openai/gpt-oss-120b'),
            // gpt-oss « réfléchit » avant de répondre : on limite cet effort (rapide, économe en quota)
            // et on ajoute une marge de tokens pour que la réflexion ne mange pas la lettre.
            'params' => array_filter(['reasoning_effort' => env('GROQ_REASONING_EFFORT', 'low')]),
            'reasoning_headroom' => (int) env('GROQ_REASONING_HEADROOM', 1000),
            // Estimation PERSONNELLE du quota quotidien, pour la jauge de la page admin.
            // À ajuster selon le quota réel de votre compte (il change souvent).
            'daily_limit' => (int) env('GROQ_DAILY_LIMIT', 1000),
        ],

        'gemini' => [
            'label' => 'Gemini',
            'driver' => 'gemini', // format d'API différent => classe dédiée
            'base_url' => 'https://generativelanguage.googleapis.com/v1beta',
            'api_key' => env('GEMINI_API_KEY'),
            // Flash-Lite : le plus gros quota gratuit (≈ 500 requêtes/jour). Les modèles « Flash » classiques
            // (3.6, 3.8) n'ont qu'environ 20 requêtes/jour en gratuit.
            'model' => env('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
            'daily_limit' => (int) env('GEMINI_DAILY_LIMIT', 500),
        ],

        'openrouter' => [
            'label' => 'OpenRouter',
            'driver' => 'openai',
            'base_url' => 'https://openrouter.ai/api/v1',
            'api_key' => env('OPENROUTER_API_KEY'),
            'model' => env('OPENROUTER_MODEL', 'meta-llama/llama-3.3-70b-instruct:free'),
            'daily_limit' => (int) env('OPENROUTER_DAILY_LIMIT', 50),
        ],

        'mistral' => [
            'label' => 'Mistral',
            'driver' => 'openai',
            'base_url' => 'https://api.mistral.ai/v1',
            'api_key' => env('MISTRAL_API_KEY'),
            'model' => env('MISTRAL_MODEL', 'mistral-small-latest'),
            'daily_limit' => (int) env('MISTRAL_DAILY_LIMIT', 500),
        ],

        'ollama' => [
            'label' => 'Ollama',
            'driver' => 'openai',
            'requires_key' => false, // Ollama tourne en local : pas de clé API
            // Activé UNIQUEMENT si OLLAMA_BASE_URL est renseigné dans .env.
            // ("/v1" = endpoint compatible OpenAI d'Ollama.)
            'base_url' => env('OLLAMA_BASE_URL') ? rtrim((string) env('OLLAMA_BASE_URL'), '/').'/v1' : null,
            'api_key' => null,
            'model' => env('OLLAMA_MODEL', 'llama3.2'),
            'daily_limit' => null,
        ],

        // Faux fournisseur pour tester TOUTE la chaîne (crédits, journal, fallback)
        // sans clé API ni quota consommé. Désactivé par défaut, et ignoré en production.
        'fake' => [
            'label' => 'Test (fake)',
            'driver' => 'fake',
            'enabled' => (bool) env('AI_FAKE_PROVIDER', false),
        ],
    ],
];