<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('credit_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['achat', 'consommation', 'remboursement', 'attribution']);
            $table->integer('amount'); // positif = crédité, négatif = débité
            $table->unsignedInteger('balance_after');
            $table->string('description')->nullable();
            $table->string('reference')->nullable()->unique(); // ex. id du paiement ou de la génération IA
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('credit_transactions');
    }
};