<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Cycle de vie d'un modèle : brouillon → publié.
     *
     * - templates.status       : 'draft' (visible seulement dans l'admin) ou 'published'.
     *                            Les modèles qui existent déjà sont considérés comme publiés,
     *                            sinon le catalogue deviendrait vide au moment de la migration.
     * - templates.published_at : date de la dernière publication.
     * - categories.default_premium : « les modèles de cette catégorie sont payants par défaut ».
     *                            L'éditeur s'en sert pour pré-cocher « Premium » à la création.
     */
    public function up(): void
    {
        Schema::table('templates', function (Blueprint $table) {
            $table->string('status', 20)->default('published')->after('is_active');
            $table->timestamp('published_at')->nullable()->after('status');
            $table->index('status');
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->boolean('default_premium')->default(false)->after('is_active');
        });

        // Les modèles déjà en base sont publiés « depuis leur création ».
        \Illuminate\Support\Facades\DB::table('templates')->update(['published_at' => \Illuminate\Support\Facades\DB::raw('created_at')]);
    }

    public function down(): void
    {
        Schema::table('templates', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropColumn(['status', 'published_at']);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn('default_premium');
        });
    }
};
