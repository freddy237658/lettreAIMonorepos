<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // exists:categories,id vérifie que l'id envoyé correspond bien
            // à une catégorie existante — impossible de créer un modèle
            // "orphelin" pointant vers une catégorie inexistante.
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'layout' => ['nullable', 'string', 'in:minimal,classic,band,sidebar'],
            'is_premium' => ['sometimes', 'boolean'],
            'is_popular' => ['sometimes', 'boolean'],

            // Le design envoyé comme objet JSON depuis React, ex. :
            // { "primaryColor": "#4f46e5", "fontFamily": "sans" }
            'design' => ['nullable', 'array'],
            'design.fontFamily' => ['nullable', 'string', 'in:sans,serif'],
            'design.headerStyle' => ['nullable', 'string', 'max:50'],
            'design.logoPosition' => ['nullable', 'string', 'in:gauche,centre,droite'],
            'design.primaryColor' => ['nullable', 'string', 'regex:/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'],
            'design.accentColor' => ['nullable', 'string', 'regex:/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'],
        ];
    }
}