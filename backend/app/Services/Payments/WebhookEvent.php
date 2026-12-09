<?php

namespace App\Services\Payments;

/**
 * Un webhook traduit dans NOTRE format, quel que soit le prestataire.
 * type : succeeded | failed | refunded | unknown
 */
final readonly class WebhookEvent
{
    public function __construct(
        public string $eventId,
        public string $type,
        public string $reference,          // notre référence "LAI-..."
        public ?string $providerReference,
        public int $amount,                // en plus petite unité de la devise
        public string $currency,
        public ?string $failureReason = null,
    ) {}

    /** Ce qu'on garde dans le journal : uniquement des faits, jamais le corps brut (numéros de téléphone, etc.). */
    public function toLog(): array
    {
        return [
            'event_id' => $this->eventId,
            'type' => $this->type,
            'reference' => $this->reference,
            'provider_reference' => $this->providerReference,
            'amount' => $this->amount,
            'currency' => $this->currency,
            'failure_reason' => $this->failureReason,
        ];
    }
}