<?php

namespace App\Http\Requests;

use App\Services\Payments\PaymentManager;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class InitiatePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // Seuls les moyens dont le prestataire est configuré sont acceptés.
        $methods = array_keys(app(PaymentManager::class)->availableMethods());

        return [
            'kind' => ['required', 'in:subscription,credit_pack'],
            // required_if : "plan" est obligatoire seulement si kind = subscription.
            'plan' => ['required_if:kind,subscription', 'nullable', 'string', 'not_in:gratuit', Rule::exists('plans', 'code')->where('is_active', true)],
            'billing_cycle' => ['nullable', 'in:mensuel,annuel'],
            'pack' => ['required_if:kind,credit_pack', 'nullable', 'string', Rule::in(array_keys(config('billing.credit_packs')))],
            'method' => ['required', 'string', Rule::in($methods)],
            'currency' => ['required', 'in:XAF,EUR'],
            'phone' => ['nullable', 'string', 'regex:/^\+?[0-9 ]{8,16}$/'],
            // Pas de règle "amount" : le prix ne vient JAMAIS du client. S'il en envoie un,
            // validated() ne le contient pas, il est ignoré.
        ];
    }

    /** Règles qui croisent deux champs : devise acceptée par le moyen choisi, téléphone requis ou non. */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $method = config('payments.methods.'.$this->input('method'));

            if (! $method) {
                return;
            }

            if (! in_array($this->input('currency'), $method['currencies'], true)) {
                $v->errors()->add('currency', "Cette devise n'est pas acceptée pour ce moyen de paiement.");
            }

            if ($method['requires_phone'] && ! $this->filled('phone')) {
                $v->errors()->add('phone', 'Le numéro de téléphone est requis pour ce moyen de paiement.');
            }
        });
    }
}