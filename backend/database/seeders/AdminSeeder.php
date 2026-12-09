<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        // Garde-fou : ce compte a un mot de passe connu de tous (il figure dans la collection Postman).
        // En production, on refuse de le créer.
        if (app()->isProduction()) {
            $this->command?->warn('AdminSeeder ignoré en production.');
            return;
        }

        // Le rôle "admin" doit exister (RoleSeeder l'a normalement déjà créé).
        // firstOrCreate = le retrouve, ou le crée s'il n'existe pas.
        $role = Role::firstOrCreate(
            ['name' => 'admin'],
            ['description' => 'Administrateur de la plateforme']
        );

        // firstOrNew : reprend le compte s'il existe déjà, sinon prépare un nouveau.
        // On peut donc relancer ce seeder sans créer de doublon.
        $admin = User::firstOrNew(['email' => 'admin@lettreai.test']);

        // forceFill ignore la liste $fillable : indispensable pour des champs
        // comme email_verified_at ou status, qu'on ne veut pas laisser modifiables
        // depuis une requête utilisateur.
        $admin->forceFill([
            'first_name' => 'Admin',
            'name' => 'LettreAI',
            'password' => 'Admin1234!', // haché automatiquement par le cast 'hashed' du modèle User
            'role_id' => $role->id,
            'status' => 'actif',
            'email_verified_at' => now(),
            'credits_balance' => 5,
        ])->save();
    }
}