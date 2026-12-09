<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdatePlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // déjà filtré par le middleware "admin" de la route
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:60'],
            'price_xaf' => ['sometimes', 'integer', 'min:0', 'max:10000000'],
            'price_eur' => ['sometimes', 'numeric', 'min:0', 'max:100000'], // en euros : 9.99
            'monthly_credits' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:100000'], // null = illimité
            'features' => ['sometimes', 'array', 'max:20'],
            'features.*' => ['string', 'max:150'],
            'is_highlighted' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'position' => ['sometimes', 'integer', 'min:0'],
        ];
    }

    /** Règles métier qui dépendent du plan visé : le plan gratuit doit rester gratuit, actif et limité. */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($this->route('plan')?->code !== 'gratuit') {
                return;
            }

            if ((int) $this->input('price_xaf', 0) > 0 || (float) $this->input('price_eur', 0) > 0) {
                $v->errors()->add('price_xaf', 'Le plan gratuit doit rester gratuit.');
            }

            if ($this->has('is_active') && ! $this->boolean('is_active')) {
                $v->errors()->add('is_active', 'Le plan gratuit ne peut pas être désactivé : chaque inscription en dépend.');
            }

            // has() est vrai même si la valeur envoyée est null : c'est ce qu'on veut détecter ici.
            if ($this->has('monthly_credits') && $this->input('monthly_credits') === null) {
                $v->errors()->add('monthly_credits', 'Le plan gratuit doit avoir un nombre de crédits limité.');
            }
        });
    }
}