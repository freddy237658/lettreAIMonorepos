<?php

namespace App\Services\AI\Providers;

use App\Exceptions\AIProviderException;
use Illuminate\Http\Client\ConnectionException;

/**
 * Gemini (Google) n'utilise PAS le format OpenAI : d'où une classe dédiée.
 * Différences : la clé passe par l'en-tête "x-goog-api-key", le modèle est
 * dans l'URL, et la réponse se trouve dans "candidates[0].content.parts".
 */
class GeminiProvider extends AbstractProvider
{
    public function isConfigured(): bool
    {
        return ! empty($this->config['api_key']) && ! empty($this->config['model']);
    }

    public function generate(string $prompt, array $options = []): string
    {
        $payload = [
            'contents' => [
                ['role' => 'user', 'parts' => [['text' => $prompt]]],
            ],
            'generationConfig' => [
                'temperature' => $options['temperature'] ?? 0.7,
                // Les modèles Gemini récents "réfléchissent" avant de répondre, et ces
                // tokens de réflexion peuvent compter dans le plafond de sortie :
                // on double la marge pour ne pas obtenir une lettre tronquée.
                'maxOutputTokens' => ($options['max_tokens'] ?? 1500) * 2,
            ],
        ];

        if (! empty($options['system'])) {
            $payload['systemInstruction'] = ['parts' => [['text' => $options['system']]]];
        }

        $url = rtrim($this->config['base_url'], '/')."/models/{$this->config['model']}:generateContent";

        try {
            $response = $this->client()
                ->withHeaders(['x-goog-api-key' => $this->config['api_key']])
                ->post($url, $payload);
        } catch (ConnectionException $e) {
            throw new AIProviderException($this->name, 'unavailable', $e->getMessage());
        }

        $this->ensureOk($response);

        // On assemble toutes les parties "texte" (en ignorant d'éventuelles parties de réflexion).
        $text = trim(
            collect(data_get($response->json(), 'candidates.0.content.parts', []))
                ->reject(fn ($part) => ! empty($part['thought']))
                ->pluck('text')
                ->filter()
                ->implode('')
        );

        if ($text === '') {
            // Arrive notamment quand Gemini bloque la réponse (filtres de sécurité).
            throw new AIProviderException($this->name, 'invalid_response', 'Réponse vide ou bloquée.');
        }

        return $text;
    }
}