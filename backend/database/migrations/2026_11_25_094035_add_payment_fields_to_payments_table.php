<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // Notre référence, envoyée au prestataire : c'est elle qui revient dans le webhook.
            // Elle est créée AVANT l'appel au prestataire (sinon un webhook très rapide arriverait
            // avant qu'on sache à quelle commande il se rapporte).
            $table->string('reference', 40)->nullable()->unique();
            $table->string('provider', 30)->nullable();           // quel prestataire traite ce paiement
            $table->string('kind', 20)->default('subscription');  // "subscription" ou "credit_pack"
            $table->foreignId('plan_id')->nullable()->constrained('plans')->nullOnDelete();
            $table->string('billing_cycle', 10)->nullable();
            $table->unsignedInteger('credits')->nullable();       // pour un pack de crédits
            $table->text('checkout_url')->nullable();             // page de paiement (carte, PayPal)
            $table->string('instructions')->nullable();           // consigne (Mobile Money : valider sur le téléphone)
            $table->timestamp('paid_at')->nullable();
            $table->string('failure_reason', 60)->nullable();
            $table->string('idempotency_key', 64)->nullable();
            // Une même clé ne peut créer qu'un seul paiement par utilisateur.
            $table->unique(['user_id', 'idempotency_key']);
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'idempotency_key']);
            $table->dropUnique(['reference']);
            $table->dropConstrainedForeignId('plan_id');
            $table->dropColumn(['reference', 'provider', 'kind', 'billing_cycle', 'credits', 'checkout_url', 'instructions', 'paid_at', 'failure_reason', 'idempotency_key']);
        });
    }
};