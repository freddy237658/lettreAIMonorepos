<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // enum() restreint la colonne à seulement ces deux valeurs possibles
            // en base de données — impossible d'y insérer autre chose, même par erreur.
            $table->enum('status', ['actif', 'suspendu'])
                ->default('actif')
                ->after('credits_balance');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};