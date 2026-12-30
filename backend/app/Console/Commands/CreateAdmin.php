<?php

namespace App\Console\Commands;

use App\Models\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

/**
 * Crée (ou promeut) un administrateur avec un mot de passe que VOUS choisissez.
 * Remplace AdminSeeder, volontairement désactivé en production (mot de passe connu de tous).
 *
 *   php artisan app:create-admin vous@exemple.com --first-name=Freddy --name=Nom
 */
class CreateAdmin extends Command
{
    protected $signature = 'app:create-admin {email} {--first-name=Admin} {--name=LettreAI} {--password= : sinon demandé en saisie masquée}';

    protected $description = 'Crée un compte administrateur (ou promeut un compte existant)';

    public function handle(): int
    {
        $email = (string) $this->argument('email');
        $password = $this->option('password') ?: $this->secret('Mot de passe (12 caractères minimum)');

        $v = Validator::make(['email' => $email, 'password' => $password], [
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:12'],
        ]);
        if ($v->fails()) {
            foreach ($v->errors()->all() as $e) {
                $this->error($e);
            }

            return self::FAILURE;
        }

        $role = Role::firstOrCreate(['name' => 'admin'], ['description' => 'Administrateur de la plateforme']);
        $user = User::firstOrNew(['email' => $email]);
        $user->forceFill([
            'first_name' => $user->first_name ?: $this->option('first-name'),
            'name' => $user->name ?: $this->option('name'),
            'password' => $password, // haché par le cast du modèle
            'role_id' => $role->id,
            'status' => 'actif',
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        $this->info("Administrateur prêt : {$email}");

        return self::SUCCESS;
    }
}
