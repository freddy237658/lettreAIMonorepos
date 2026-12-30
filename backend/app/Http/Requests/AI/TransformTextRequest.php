<?php

namespace App\Http\Requests\AI;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TransformTextRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // ~6000 caractères = plus de deux pages A4 : largement assez pour une lettre.
            'text' => ['required', 'string', 'max:6000'],
            'tone' => ['nullable', 'string', 'in:formel,professionnel,academique,cordial,administratif,simple'],
            // Langue dans laquelle la lettre doit être rédigée (langue de l'interface).
            'language' => ['nullable', 'string', 'in:fr,en'],
            'letter_id' => ['nullable', 'integer', Rule::exists('letters', 'id')->where('user_id', $this->user()->id)],
        ];
    }
}