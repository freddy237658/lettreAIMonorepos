<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

// Une "Resource" transforme un modèle Eloquent (qui contient TOUTES les colonnes,
// y compris le mot de passe hashé) en un tableau JSON propre et choisi à la main.
// Sans ça, on risquerait d'exposer des colonnes sensibles par accident.
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'firstName' => $this->first_name,
            'lastName' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'city' => $this->city,
            'country' => $this->country,
            'address' => $this->address,
            'profession' => $this->profession,
            'institution' => $this->institution,
            'role' => $this->role?->name ?? 'utilisateur',
            'status' => $this->status,
            'creditsBalance' => $this->credits_balance,
            'emailVerified' => $this->hasVerifiedEmail(),

            // Préférences (Module 2 — correspond à Settings.tsx côté frontend)
            'locale' => $this->locale,
            'theme' => $this->theme,
            'defaultFont' => $this->default_font,
            'defaultLetterFormat' => $this->default_letter_format,
            'notifyLetters' => $this->notify_letters,
            'notifyCredits' => $this->notify_credits,
            'notifyNews' => $this->notify_news,

            // On ne stocke que le CHEMIN du fichier en base (ex. "avatars/xyz.jpg"),
            // mais le frontend a besoin d'une URL complète pour afficher l'image.
            // Storage::disk('public')->url() construit cette URL à la volée.
            'photoUrl' => $this->photo_path ? Storage::disk('public')->url($this->photo_path) : null,
            'signatureUrl' => $this->signature_path ? Storage::disk('public')->url($this->signature_path) : null,
        ];
    }
}