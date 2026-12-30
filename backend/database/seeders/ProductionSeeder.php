<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Données de base d'une installation neuve : rôles, plans tarifaires, catalogue de modèles.
 * Idempotent (relançable sans doublon).
 * Compte administrateur : créé UNIQUEMENT si ADMIN_EMAIL et ADMIN_PASSWORD sont définis dans l'environnement
 * (jamais écrits dans le code) et si ce compte n'existe pas encore : un mot de passe changé ensuite n'est
 * donc jamais écrasé. Sinon : `php artisan app:create-admin`.
 */
class ProductionSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([RoleSeeder::class, PlanSeeder::class, CatalogSeeder::class]);

        $email = (string) config('app.initial_admin.email');
        $password = (string) config('app.initial_admin.password');
        if ($email === '' || $password === '') {
            return;
        }
        if (User::where('email', $email)->exists()) {
            $this->command?->info("Administrateur {$email} déjà présent : inchangé.");

            return;
        }
        if (mb_strlen($password) < 12) {
            $this->command?->error('ADMIN_PASSWORD trop court (12 caractères minimum) : administrateur non créé.');

            return;
        }
        $role = Role::firstOrCreate(['name' => 'admin'], ['description' => 'Administrateur de la plateforme']);
        User::forceCreate([
            'email' => $email,
            'first_name' => config('app.initial_admin.first_name'),
            'name' => config('app.initial_admin.name'),
            'password' => $password, // haché par le cast du modèle
            'role_id' => $role->id,
            'status' => 'actif',
            'email_verified_at' => now(),
        ]);
        $this->command?->info("Administrateur créé : {$email}");
    }
}
