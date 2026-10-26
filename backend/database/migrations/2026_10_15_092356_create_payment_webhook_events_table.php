<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_webhook_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('provider'); // ex. orange_money, stripe...
            $table->string('event_id')->unique(); // id fourni par le prestataire, empêche les doublons
            $table->string('event_type');
            $table->json('payload'); // à filtrer : ne pas stocker de données de carte brutes
            $table->enum('status', ['recu', 'traite', 'ignore', 'erreur'])->default('recu');
            $table->text('error_message')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_webhook_events');
    }
};