<?php

return [
    // Les prestataires de paiement disponibles. "driver" = quelle classe PHP sait leur parler.
    // Le jour où vous choisissez un vrai prestataire, vous ajoutez une entrée ici et une classe dans
    // app/Services/Payments/Providers/, sans toucher au reste de l'application.
    'providers' => [
        'sandbox' => [
            'driver' => 'sandbox',
            'enabled' => (bool) env('PAYMENTS_SANDBOX', false),
            'webhook_secret' => env('PAYMENTS_SANDBOX_SECRET'),
            'tolerance' => 300, // un webhook plus vieux que 5 minutes est rejeté (anti-rejeu)
        ],
    ],

    // Quel prestataire traite quel moyen de paiement, et dans quelles devises.
    // Un moyen n'est proposé à l'utilisateur que si son prestataire est configuré.
    'methods' => [
        'orange_money' => ['label' => 'Orange Money', 'provider' => env('PAYMENTS_PROVIDER_ORANGE_MONEY', 'sandbox'), 'currencies' => ['XAF'], 'requires_phone' => true],
        'mtn_momo' => ['label' => 'MTN Mobile Money', 'provider' => env('PAYMENTS_PROVIDER_MTN_MOMO', 'sandbox'), 'currencies' => ['XAF'], 'requires_phone' => true],
        'carte' => ['label' => 'Carte bancaire', 'provider' => env('PAYMENTS_PROVIDER_CARD', 'sandbox'), 'currencies' => ['XAF', 'EUR'], 'requires_phone' => false],
        'paypal' => ['label' => 'PayPal', 'provider' => env('PAYMENTS_PROVIDER_PAYPAL', 'sandbox'), 'currencies' => ['EUR'], 'requires_phone' => false],
    ],
];