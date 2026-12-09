<?php

namespace App\Services\AI\Providers;

/**
 * Faux fournisseur pour le développement : aucun appel réseau, aucun quota.
 * Il permet de tester crédits, journal et fallback sans clé API.
 */
class FakeProvider extends AbstractProvider
{
    public function isConfigured(): bool
    {
        // Garde-fou : jamais actif en production, même si on oublie le drapeau dans .env.
        return (bool) ($this->config['enabled'] ?? false) && ! app()->isProduction();
    }

    public function generate(string $prompt, array $options = []): string
    {
        usleep(400_000); // simule ~0,4 s de latence

        return "Madame, Monsieur,\n\n"
            ."[Texte de démonstration : le mode test est actif, aucun fournisseur IA réel n'a été appelé.]\n\n"
            .'Veuillez agréer, Madame, Monsieur, mes salutations distinguées.';
    }
}