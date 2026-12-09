<?php

namespace App\Http\Requests\Letter;

use Illuminate\Foundation\Http\FormRequest;

class UpdateLetterRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Ici le contrôleur appelle déjà $this->authorize('update', $letter)
        // AVANT même d'atteindre ce Form Request (voir étape 4) — donc à ce
        // stade, si on est arrivé jusqu'ici, c'est déjà autorisé.
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:150'],
            'content' => ['sometimes', 'required', 'string'],
            'style' => ['sometimes', 'nullable', 'array'],
            'status' => ['sometimes', 'string', 'in:brouillon,genere,modifie,archive'],
        ];
    }
}