<?php

namespace App\Services\Payments\Contracts;

use App\Models\Payment;
use App\Services\Payments\PaymentInitiation;
use App\Services\Payments\WebhookEvent;
use Illuminate\Http\Request;

/**
 * Le contrat de TOUT prestataire de paiement (§5.9 : architecture indépendante du prestataire).
 * Le reste de l'application ne connaît que ces 4 méthodes.
 */
interface PaymentProviderInterface
{
    public function name(): string;

    /** Utilisable ? (clés présentes, activé, pas en production pour le sandbox...) */
    public function isConfigured(): bool;

    /**
     * Demande au prestataire de préparer le paiement. Renvoie une page de paiement à ouvrir
     * (carte, PayPal) ou une consigne à afficher (Mobile Money).
     *
     * @throws \App\Exceptions\PaymentProviderException
     */
    public function initiate(Payment $payment, array $context = []): PaymentInitiation;

    /**
     * Vérifie l'authenticité d'un webhook reçu et le traduit dans notre format commun.
     *
     * @throws \App\Exceptions\InvalidWebhookException si la signature ne correspond pas
     */
    public function parseWebhook(Request $request): WebhookEvent;
}