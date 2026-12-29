<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Déjà filtré par le middleware 'admin' sur la route — pas de double vérification ici.
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'icon' => ['nullable', 'string', 'max:50'], // ex. "bi-briefcase-fill"
            'description' => ['nullable', 'string'],
            'position' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
            // Les modèles de cette catégorie sont payants par défaut (pré-coche « Premium » dans l'éditeur).
            'default_premium' => ['sometimes', 'boolean'],
        ];
    }
}
