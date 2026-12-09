<?php

namespace Database\Seeders;

use App\Models\Plan;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    public function run(): void
    {
        // Montants de départ, à ajuster : price_xaf en FCFA, price_eur en CENTIMES (999 = 9,99 €).
        // monthly_credits : null = illimité.
        $plans = [
            ['code' => 'gratuit', 'name' => 'Gratuit', 'price_xaf' => 0, 'price_eur' => 0, 'monthly_credits' => 5,
                'is_highlighted' => false, 'position' => 1,
                'features' => ['5 lettres par mois', 'Modèles gratuits', 'Téléchargement PDF', 'Support par e-mail']],
            ['code' => 'premium', 'name' => 'Premium', 'price_xaf' => 6500, 'price_eur' => 999, 'monthly_credits' => null,
                'is_highlighted' => true, 'position' => 2,
                'features' => ['Lettres illimitées', 'Tous les modèles premium', 'Personnalisation avancée', 'Support prioritaire']],
            ['code' => 'entreprise', 'name' => 'Entreprise', 'price_xaf' => 19500, 'price_eur' => 2999, 'monthly_credits' => null,
                'is_highlighted' => false, 'position' => 3,
                'features' => ['Tout le contenu premium', "Gestion d'équipe", 'API personnalisée', 'Facturation entreprise']],
        ];

        foreach ($plans as $plan) {
            $attributes = $plan;
            unset($attributes['code']);

            // firstOrCreate : crée le plan s'il manque, mais NE TOUCHE PAS à un plan existant.
            // Relancer le seeder n'écrase donc jamais les prix modifiés par l'admin.
            Plan::firstOrCreate(['code' => $plan['code']], $attributes + ['is_active' => true]);
        }
    }
}