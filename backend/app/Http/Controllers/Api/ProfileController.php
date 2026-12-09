<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdatePreferencesRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    /**
     * Met à jour les informations personnelles de l'utilisateur CONNECTÉ.
     * On ne reçoit jamais d'id dans l'URL : $request->user() est TOUJOURS
     * l'utilisateur authentifié via son token Sanctum — impossible de
     * modifier le profil de quelqu'un d'autre par cette route.
     */
    public function update(UpdateProfileRequest $request)
    {
        $user = $request->user();

        // validated() ne retourne QUE les champs qui ont passé la validation
        // du Form Request — jamais de champ "en trop" envoyé par erreur/malveillance.
        $user->update($request->validated());

        return new UserResource($user->load('role'));
    }

    /**
     * Met à jour les préférences (langue, thème, notifications...).
     * Séparé de update() car ce sont deux formulaires distincts côté frontend
     * (page Settings.tsx vs onglet Profil de Account.tsx).
     */
    public function updatePreferences(UpdatePreferencesRequest $request)
    {
        $user = $request->user();
        $user->update($request->validated());

        return new UserResource($user->load('role'));
    }

    /**
     * Upload de la photo de profil.
     */
    public function uploadPhoto(Request $request)
    {
        // Validation manuelle ici (pas de Form Request dédié car c'est
        // une seule règle simple) :
        // - image : doit être un vrai fichier image
        // - max:2048 : 2048 Ko = 2 Mo maximum
        $request->validate([
            'photo' => ['required', 'image', 'max:2048'],
        ]);

        $user = $request->user();

        // Si l'utilisateur avait déjà une photo, on supprime l'ancienne
        // pour ne pas accumuler des fichiers orphelins sur le disque.
        if ($user->photo_path) {
            Storage::disk('public')->delete($user->photo_path);
        }

        // store() enregistre le fichier dans storage/app/public/avatars/
        // avec un nom généré automatiquement, et retourne le chemin relatif.
        $path = $request->file('photo')->store('avatars', 'public');

        $user->update(['photo_path' => $path]);

        return new UserResource($user->load('role'));
    }

    /**
     * Upload de la signature (même logique que la photo, dossier différent).
     */
    public function uploadSignature(Request $request)
    {
        $request->validate([
            'signature' => ['required', 'image', 'max:1024'],
        ]);

        $user = $request->user();

        if ($user->signature_path) {
            Storage::disk('public')->delete($user->signature_path);
        }

        $path = $request->file('signature')->store('signatures', 'public');
        $user->update(['signature_path' => $path]);

        return new UserResource($user->load('role'));
    }
}