<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('templates', function (Blueprint $table) {
            // JSON plutôt que des colonnes séparées (primary_color, font...) :
            // on évite une migration à chaque fois qu'on ajoute une option
            // de style — on ajoute juste une clé dans le JSON.
            // C'est le même principe que `letters.style` déjà en place.
            $table->json('design')->nullable()->after('layout');
        });
    }

    public function down(): void
    {
        Schema::table('templates', function (Blueprint $table) {
            $table->dropColumn('design');
        });
    }
};