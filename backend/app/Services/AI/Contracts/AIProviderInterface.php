<?php

namespace App\Services\AI\Contracts;

/**
 * Le "contrat" que TOUT fournisseur IA doit respecter (§10 du cahier des charges).
 *
 * Intérêt : le reste de l'application (AIManager, contrôleurs) ne sait pas
 * quel fournisseur répond derrière. Ajouter un 6e fournisseur demain = écrire
 * une classe qui respecte ce contrat, sans toucher au reste du code.
 */
interface AIProviderInterface
{
    /** Nom technique du fournisseur (clé dans config/ai.php), ex. "groq". */
    public function name(): string;

    /** Ce fournisseur peut-il être utilisé ? (clé API présente, URL définie...) */
    public function isConfigured(): bool;

    /**
     * Envoie le prompt au fournisseur et renvoie le texte généré.
     *
     * $options accepte : 'system' (consignes générales), 'temperature', 'max_tokens'.
     *
     * @throws \App\Exceptions\AIProviderException si le fournisseur échoue
     */
    public function generate(string $prompt, array $options = []): string;
}