<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class TemplateFieldRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // 'name' est le nom TECHNIQUE (ex. "entreprise") utilisé comme clé
            // dans letters.data plus tard — pas d'espace, pas d'accent, pour
            // rester une clé JSON/variable propre.
            'name' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9_]+$/'],
            'label' => ['required', 'string', 'max:150'], // texte affiché à l'utilisateur
            'type' => ['required', 'string', 'in:text,textarea,email,tel,date,select,number,address,file,richtext'],
            'required' => ['sometimes', 'boolean'],
            'placeholder' => ['nullable', 'string', 'max:150'],
            'options' => ['nullable', 'array'], // uniquement utile si type = select
            'half_width' => ['sometimes', 'boolean'],
            'position' => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.regex' => 'Le nom technique ne doit contenir que des lettres minuscules, chiffres et underscores.',
        ];
    }
}