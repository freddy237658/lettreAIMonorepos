<?php

namespace App\Services\Payments;

/** Ce que le prestataire renvoie à l'ouverture d'un paiement. */
final readonly class PaymentInitiation
{
    public function __construct(
        public ?string $providerReference = null, // l'identifiant côté prestataire
        public ?string $checkoutUrl = null,       // page de paiement à ouvrir (carte, PayPal)
        public ?string $instructions = null,      // consigne à afficher (Mobile Money)
    ) {}
}