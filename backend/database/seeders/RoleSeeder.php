<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['name' => 'utilisateur', 'description' => 'Utilisateur standard'],
            ['name' => 'premium', 'description' => 'Utilisateur avec abonnement payant'],
            ['name' => 'admin', 'description' => 'Administrateur de la plateforme'],
        ] as $role) {
            Role::firstOrCreate(['name' => $role['name']], $role);
        }
    }
}