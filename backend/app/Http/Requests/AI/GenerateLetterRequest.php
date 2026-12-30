<?php

namespace App\Http\Requests\AI;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GenerateLetterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Le frontend parle en slugs (comme au Module 4).
            'template_id' => ['required', 'string', 'exists:templates,slug'],
            'data' => ['required', 'array'],
            // "data.*" = chaque valeur du tableau. Plafond de taille : on ne laisse pas
            // un client envoyer 10 Mo de texte à un fournisseur IA.
            'data.*' => ['nullable', 'string', 'max:5000'],
            'tone' => ['nullable', 'string', 'in:formel,professionnel,academique,cordial,administratif,simple'],
            // Langue dans laquelle la lettre doit être rédigée (langue de l'interface).
            'language' => ['nullable', 'string', 'in:fr,en'],
            // Optionnel : relie l'appel à une lettre existante... qui doit appartenir à l'utilisateur.
            'letter_id' => ['nullable', 'integer', Rule::exists('letters', 'id')->where('user_id', $this->user()->id)],
        ];
    }
}