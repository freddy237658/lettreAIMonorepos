<?php

namespace App\Http\Requests\Profile;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePreferencesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // in:fr,en → seules ces deux valeurs sont acceptées
            'locale' => ['sometimes', 'string', 'in:fr,en'],
            'theme' => ['sometimes', 'string', 'in:clair,sombre'],
            'default_font' => ['sometimes', 'string', 'in:sans,serif'],
            'default_letter_format' => ['sometimes', 'string', 'in:A4,Letter'],
            // boolean → accepte true/false, 1/0, "1"/"0"
            'notify_letters' => ['sometimes', 'boolean'],
            'notify_credits' => ['sometimes', 'boolean'],
            'notify_news' => ['sometimes', 'boolean'],
        ];
    }
}