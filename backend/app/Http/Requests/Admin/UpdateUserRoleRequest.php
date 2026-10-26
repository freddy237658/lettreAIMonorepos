<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateUserRoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Ici 'true' est volontaire : la vérification "est-admin" est déjà faite
        // en amont par le middleware 'admin' sur la route (étape 5).
        // On ne duplique pas la même logique à deux endroits différents.
        return true;
    }

    public function rules(): array
    {
        return [
            // exists:roles,name vérifie que la valeur envoyée correspond
            // à un nom de rôle qui existe réellement dans la table `roles`.
            'role' => ['required', 'string', 'exists:roles,name'],
        ];
    }
}