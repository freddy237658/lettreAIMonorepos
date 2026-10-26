<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subscription_id')->nullable()->constrained()->nullOnDelete();
            $table->string('label');
            $table->unsignedInteger('amount');
            $table->string('currency', 3)->default('XAF');
            $table->enum('method', ['carte', 'paypal', 'orange_money', 'mtn_momo', 'autre']);
            $table->enum('status', ['en_attente', 'paye', 'echoue', 'rembourse'])->default('en_attente');
            $table->string('provider_reference')->nullable()->unique();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};