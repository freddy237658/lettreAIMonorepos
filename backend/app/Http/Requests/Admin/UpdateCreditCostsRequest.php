<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCreditCostsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // 0 = opération gratuite. "sometimes" : on peut ne modifier qu'un seul tarif.
        $rule = ['sometimes', 'integer', 'min:0', 'max:100'];

        return [
            'generate' => $rule,
            'rewrite' => $rule,
            'correct' => $rule,
            'shorten' => $rule,
            'expand' => $rule,
        ];
    }
}