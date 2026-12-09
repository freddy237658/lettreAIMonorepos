<?php

return [
    // Remise appliquée au paiement annuel (-20 %).
    'annual_discount' => 0.20,

    // Packs de crédits à l'achat. price_xaf en FCFA, price_eur en CENTIMES (300 = 3,00 €).
    // Montants de départ à ajuster.
    'credit_packs' => [
        'pack-20' => ['credits' => 20, 'price_xaf' => 2000, 'price_eur' => 300],
        'pack-50' => ['credits' => 50, 'price_xaf' => 4500, 'price_eur' => 650],
        'pack-100' => ['credits' => 100, 'price_xaf' => 8000, 'price_eur' => 1200],
    ],
];