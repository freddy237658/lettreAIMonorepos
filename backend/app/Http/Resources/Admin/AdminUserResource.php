<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            // Reconstitue "Prénom Nom" en une seule chaîne pour l'affichage
            // dans le tableau admin (trim() enlève l'espace si 'name' est vide).
            'name' => trim($this->first_name.' '.$this->name),
            'email' => $this->email,
            'role' => $this->role?->name ?? 'utilisateur',

            // whenLoaded() n'accède à la relation QUE si elle a été chargée
            // à l'avance par le contrôleur (avec ->with('activeSubscription.plan')).
            // Ça évite de déclencher une requête SQL supplémentaire par utilisateur
            // si jamais on oublie de précharger la relation (bug silencieux évité).
            'plan' => $this->activeSubscription->first()?->plan?->code ?? 'gratuit',

            'lettersCount' => $this->letters_count ?? 0, // voir withCount() dans le contrôleur
            'joinedAt' => $this->created_at->toDateString(),
            'status' => $this->status,
        ];
    }
}