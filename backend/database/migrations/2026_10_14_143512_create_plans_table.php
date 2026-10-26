<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique(); // gratuit | premium | entreprise
            $table->string('name');
            $table->unsignedInteger('price_xaf')->default(0);
            $table->unsignedInteger('price_eur')->default(0);
            $table->unsignedInteger('monthly_credits')->nullable(); // null = illimité
            $table->json('features')->nullable();
            $table->boolean('is_highlighted')->default(false);
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plans');
    }
};