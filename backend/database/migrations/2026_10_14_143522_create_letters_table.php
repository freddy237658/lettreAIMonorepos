<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('letters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('template_id')->constrained()->restrictOnDelete();
            $table->string('title');
            $table->json('data'); // valeurs saisies dans le formulaire dynamique
            $table->string('tone')->default('professionnel');
            $table->longText('content'); // texte final affiché/édité
            $table->json('style')->nullable(); // police, taille, interligne, marges, signature
            $table->enum('status', ['brouillon', 'genere', 'modifie', 'archive'])->default('genere');
            $table->string('pdf_path')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('letters');
    }
};