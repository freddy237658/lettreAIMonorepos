<?php

namespace App\Policies;

use App\Models\Letter;
use App\Models\User;

/**
 * Une Policy centralise les règles "qui a le droit de faire quoi" sur UN
 * type de modèle précis. Avantage : la règle n'est écrite qu'UNE SEULE FOIS
 * ici, au lieu d'être recopiée (et potentiellement oubliée) dans chaque
 * méthode du contrôleur.
 *
 * Laravel découvre cette classe automatiquement grâce à la convention de
 * nommage (LetterPolicy ↔ modèle Letter) — pas besoin de l'enregistrer
 * manuellement quelque part.
 */
class LetterPolicy
{
    /**
     * Chaque méthode ci-dessous correspond à une "action" nommée, qu'on
     * appellera depuis le contrôleur avec $this->authorize('view', $letter).
     * Elle doit retourner true (autorisé) ou false (refusé → erreur 403).
     */
    public function view(User $user, Letter $letter): bool
    {
        // Le propriétaire peut toujours voir sa lettre. Un admin peut tout voir
        // (utile plus tard pour le support/modération).
        return $user->id === $letter->user_id || $user->isAdmin();
    }

    public function update(User $user, Letter $letter): bool
    {
        return $user->id === $letter->user_id;
    }

    public function delete(User $user, Letter $letter): bool
    {
        return $user->id === $letter->user_id;
    }
}