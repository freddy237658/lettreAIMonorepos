<?php

namespace App\Services\AI\Providers;

use App\Exceptions\AIProviderException;
use Illuminate\Http\Client\ConnectionException;

/**
 * Parle à tout fournisseur qui copie l'API d'OpenAI ("chat completions") :
 * Groq, Mistral, OpenRouter, Ollama... Une classe, quatre fournisseurs.
 */
class OpenAICompatibleProvider extends AbstractProvider
{
    public function isConfigured(): bool
    {
        if (empty($this->config['base_url']) || empty($this->config['model'])) {
            return false;
        }

        // Par défaut une clé est exigée ; Ollama déclare requires_key = false.
        $needsKey = $this->config['requires_key'] ?? true;

        return ! $needsKey || ! empty($this->config['api_key']);
    }

    public function generate(string $prompt, array $options = []): string
    {
        $messages = [];

        if (! empty($options['system'])) {
            $messages[] = ['role' => 'system', 'content' => $options['system']];
        }
        $messages[] = ['role' => 'user', 'content' => $prompt];

        try {
            $request = $this->client();

            if (! empty($this->config['api_key'])) {
                $request = $request->withToken($this->config['api_key']); // en-tête "Authorization: Bearer ..."
            }

            $response = $request->post(rtrim($this->config['base_url'], '/').'/chat/completions', [
                'model' => $this->config['model'],
                'messages' => $messages,
                'temperature' => $options['temperature'] ?? 0.7,
                'max_tokens' => $options['max_tokens'] ?? 1500,
            ]);
        } catch (ConnectionException $e) {
            // Délai dépassé, DNS introuvable, connexion refusée...
            throw new AIProviderException($this->name, 'unavailable', $e->getMessage());
        }

        $this->ensureOk($response);

        // data_get() lit un chemin imbriqué sans erreur si une clé manque.
        $text = trim((string) data_get($response->json(), 'choices.0.message.content', ''));

        if ($text === '') {
            throw new AIProviderException($this->name, 'invalid_response', 'Réponse vide du fournisseur.');
        }

        return $text;
    }
}