<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_usage', function (Blueprint $table) {
            $table->id();
            $table->date('date');
            $table->string('provider');
            $table->unsignedInteger('calls_count')->default(0);
            $table->unsignedInteger('success_count')->default(0);
            $table->unsignedInteger('error_count')->default(0);
            $table->unsignedInteger('avg_latency_ms')->default(0);
            $table->timestamps();

            $table->unique(['date', 'provider']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_usage');
    }
};