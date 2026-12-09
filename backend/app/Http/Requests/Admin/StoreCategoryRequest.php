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
            'icon' => ['nullable', 'string', 'max:50'], // ex. "bi-briefcase-fill"
            'position' => ['nullable', 'integer', 'min:0'],

                   // CHANGEMENT : la catégorie est désignée par son SLUG (c'est tout ce que le frontend connaît).
            'category' => ['required', 'string', 'exists:categories,slug'],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'layout' => ['nullable', 'string', 'in:minimal,classic,band,sidebar'],
            'is_premium' => ['sometimes', 'boolean'],
            'is_popular' => ['sometimes', 'boolean'],
            'design' => ['nullable', 'array'],
            'design.primaryColor' => ['nullable', 'string', 'max:20'],
            'design.accentColor' => ['nullable', 'string', 'max:20'],
            'design.fontFamily' => ['nullable', 'string', 'in:sans,serif'],
            'design.headerStyle' => ['nullable', 'string', 'max:50'],
            'design.logoPosition' => ['nullable', 'string', 'in:gauche,centre,droite'],
        ];
    }
}