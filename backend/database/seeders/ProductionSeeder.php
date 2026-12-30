<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Données de base d'une installation neuve : rôles, plans tarifaires, catalogue de modèles.
 * Idempotent (relançable sans doublon). Ne crée AUCUN compte : voir `php artisan app:create-admin`.
 */
class ProductionSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([RoleSeeder::class, PlanSeeder::class, CatalogSeeder::class]);
    }
}
