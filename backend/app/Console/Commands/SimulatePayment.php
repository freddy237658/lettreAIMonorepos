<?php

namespace App\Console\Commands;

use App\Models\Payment;
use App\Services\Payments\PaymentService;
use Illuminate\Console\Command;
use Illuminate\Http\Request;

/**
 * Outil de DÉVELOPPEMENT : joue le rôle du prestataire de paiement « sandbox ».
 * Il fabrique un webhook signé (HMAC) et le fait traiter par le vrai code (PaymentService::handleWebhook),
 * exactement comme le ferait Orange Money ou Stripe en production.
 *
 *   php artisan payments:simulate LAI-XXXXXXXX            → paiement réussi
 *   php artisan payments:simulate LAI-XXXXXXXX --fail     → paiement échoué
 */
class SimulatePayment extends Command
{
    protected $signature = 'payments:simulate {reference} {--fail : Simule un échec}';

    protected $description = '[DEV] Simule la confirmation (ou l\'échec) d\'un paiement sandbox via un webhook signé';

    public function handle(PaymentService $payments): int
    {
        if (app()->isProduction()) {
            $this->error('Commande réservée au développement.');

            return self::FAILURE;
        }

        $payment = Payment::where('reference', $this->argument('reference'))->first();
        if (! $payment) {
            $this->error('Paiement introuvable.');

            return self::FAILURE;
        }

        $secret = (string) config('payments.providers.sandbox.webhook_secret');
        if ($secret === '') {
            $this->error('PAYMENTS_SANDBOX_SECRET est vide dans .env.');

            return self::FAILURE;
        }

        $body = json_encode([
            'id' => 'evt_'.uniqid(),
            'type' => $this->option('fail') ? 'payment.failed' : 'payment.succeeded',
            'reference' => $payment->reference,
            'provider_id' => 'sbx_cli',
            'amount' => (int) $payment->amount,
            'currency' => $payment->currency,
            'failure_reason' => $this->option('fail') ? 'Refusé (simulation)' : null,
        ]);

        $timestamp = (string) time();
        $request = Request::create('/webhooks/payments/sandbox', 'POST', [], [], [], [
            'HTTP_X_SANDBOX_TIMESTAMP' => $timestamp,
            'HTTP_X_SANDBOX_SIGNATURE' => hash_hmac('sha256', $timestamp.'.'.$body, $secret),
            'CONTENT_TYPE' => 'application/json',
        ], $body);

        $outcome = $payments->handleWebhook('sandbox', $request);
        $this->info("Webhook traité : {$outcome}");

        return self::SUCCESS;
    }
}
