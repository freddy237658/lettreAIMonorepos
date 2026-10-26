<?php

namespace App\Http\Requests\Profile;

use Illuminate\Foundation\Http\FormRequest;

// Un "Form Request" est une classe dédiée UNIQUEMENT à la validation d'une requête.
// Avantage : le contrôleur reste propre (il ne contient que la logique métier),
// et cette classe est réutilisable/testable indépendamment.
class UpdateProfileRequest extends FormRequest
{
    /**
     * authorize() répond à la question : "cet utilisateur a-t-il le droit
     * de faire CETTE action précise ?" (pas "est-il connecté" — ça, c'est
     * déjà vérifié par le middleware auth:sanctum sur la route).
     * Ici, tout utilisateur connecté peut modifier SON PROPRE profil.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * rules() définit ce qui est accepté. 'sometimes' veut dire :
     * "si le champ est présent dans la requête, valide-le avec ces règles,
     * mais ce n'est pas obligatoire de l'envoyer à chaque fois"
     * — utile pour un formulaire où l'utilisateur ne modifie qu'un seul champ.
     */
    public function rules(): array
    {
        return [
            'first_name' => ['sometimes', 'required', 'string', 'max:100'],
            'name' => ['sometimes', 'nullable', 'string', 'max:100'], // nom de famille
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'country' => ['sometimes', 'nullable', 'string', 'max:100'],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'profession' => ['sometimes', 'nullable', 'string', 'max:150'],
            'institution' => ['sometimes', 'nullable', 'string', 'max:150'],
        ];
    }
}