<?php

namespace App\Services\Payments\Providers;

use App\Exceptions\InvalidWebhookException;
use App\Models\Payment;
use App\Services\Payments\Contracts\PaymentProviderInterface;
use App\Services\Payments\PaymentInitiation;
use App\Services\Payments\WebhookEvent;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Faux prestataire pour le développement. Il ne déplace aucun argent, mais ses webhooks sont
 * signés (HMAC-SHA256 + horodatage) comme ceux d'un vrai prestataire : le code qui les vérifie
 * est donc exactement celui qui protégera la production.
 */
class SandboxProvider implements PaymentProviderInterface
{
    public function __construct(private readonly string $name, private readonly array $config) {}

    public function name(): string
    {
        return $this->name;
    }

    public function isConfigured(): bool
    {
        // Garde-fou : jamais actif en production, même si on oublie PAYMENTS_SANDBOX=false.
        return (bool) ($this->config['enabled'] ?? false)
            && ! empty($this->config['webhook_secret'])
            && ! app()->isProduction();
    }

    public function initiate(Payment $payment, array $context = []): PaymentInitiation
    {
        $isMobile = in_array($payment->method, ['orange_money', 'mtn_momo'], true);

        return new PaymentInitiation(
            providerReference: 'sbx_'.Str::lower(Str::random(12)),
            // Carte et PayPal : une page de paiement. Mobile Money : une consigne sur le téléphone.
            checkoutUrl: $isMobile ? null : url("/sandbox/checkout/{$payment->reference}"),
            instructions: $isMobile ? 'Simulation : validez le paiement sur votre téléphone (code USSD).' : null,
        );
    }

    public function parseWebhook(Request $request): WebhookEvent
    {
        $secret = (string) $this->config['webhook_secret'];
        $timestamp = (string) $request->header('X-Sandbox-Timestamp', '');
        $signature = (string) $request->header('X-Sandbox-Signature', '');

        // getContent() = le corps EXACT reçu, octet pour octet. La signature porte sur ces octets :
        // la recalculer à partir d'un tableau décodé puis ré-encodé donnerait un résultat différent.
        $body = $request->getContent();

        if ($timestamp === '' || $signature === '' || ! ctype_digit($timestamp)) {
            throw new InvalidWebhookException('En-têtes de signature manquants.');
        }

        // Anti-rejeu : un attaquant qui aurait copié un vrai webhook ne peut pas le renvoyer plus tard.
        if (abs(time() - (int) $timestamp) > (int) ($this->config['tolerance'] ?? 300)) {
            throw new InvalidWebhookException('Horodatage hors tolérance : rejeu possible.');
        }

        // La signature couvre l'horodatage ET le corps : on ne peut modifier ni l'un ni l'autre.
        $expected = hash_hmac('sha256', $timestamp.'.'.$body, $secret);

        // hash_equals compare en temps constant : un simple === laisserait deviner la signature
        // caractère par caractère en mesurant les temps de réponse.
        if (! hash_equals($expected, $signature)) {
            throw new InvalidWebhookException('Signature invalide.');
        }

        $data = json_decode($body, true);

        if (! is_array($data) || ! isset($data['id'], $data['type'], $data['reference'])) {
            throw new InvalidWebhookException('Corps du webhook invalide.');
        }

        return new WebhookEvent(
            eventId: (string) $data['id'],
            type: match ($data['type']) {
                'payment.succeeded' => 'succeeded',
                'payment.failed' => 'failed',
                'payment.refunded' => 'refunded',
                default => 'unknown', // un type qu'on ne gère pas : ignoré sans erreur
            },
            reference: (string) $data['reference'],
            providerReference: isset($data['provider_id']) ? (string) $data['provider_id'] : null,
            amount: (int) ($data['amount'] ?? 0),
            currency: strtoupper((string) ($data['currency'] ?? '')),
            failureReason: isset($data['failure_reason']) ? Str::limit((string) $data['failure_reason'], 60, '') : null,
        );
    }
}