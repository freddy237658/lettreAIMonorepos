<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('app_notifications', function (Blueprint $table) {
            $table->string('link')->nullable()->after('text');          // chemin interne ouvert au clic (ex. /app/historique)
            $table->timestamp('read_at')->nullable()->after('read');
            $table->uuid('batch')->nullable()->after('read_at')->index(); // regroupe les notifications d'une même diffusion admin
            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::table('app_notifications', function (Blueprint $table) {
            $table->dropIndex(['user_id', 'created_at']);
            $table->dropColumn(['link', 'read_at', 'batch']);
        });
    }
};
