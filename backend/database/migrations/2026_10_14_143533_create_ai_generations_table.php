<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_generations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('letter_id')->nullable()->constrained()->nullOnDelete();
            $table->enum('task', ['generate', 'rewrite', 'correct', 'shorten', 'expand']);
            $table->string('provider'); // gemini | groq | mistral | openrouter | ollama
            $table->enum('status', ['succes', 'fallback', 'erreur'])->default('succes');
            $table->unsignedInteger('latency_ms')->default(0);
            $table->unsignedInteger('credits_used')->default(1);
            $table->text('error_message')->nullable();
            $table->timestamps();

            $table->index(['provider', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_generations');
    }
};