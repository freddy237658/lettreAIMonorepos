<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GrantSubscriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // not_in:gratuit : revenir au plan gratuit = révoquer, pas "attribuer". Puis le plan doit exister et être actif.
            'plan' => ['required', 'string', 'not_in:gratuit', Rule::exists('plans', 'code')->where('is_active', true)],
            'billing_cycle' => ['nullable', 'string', 'in:mensuel,annuel'],
            'ends_at' => ['nullable', 'date', 'after:now'],
        ];
    }

    public function messages(): array
    {
        return ['plan.not_in' => "Pour revenir au plan gratuit, révoquez l'abonnement (DELETE)."];
    }
}