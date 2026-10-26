<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('template_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('template_id')->constrained()->cascadeOnDelete();
            $table->string('name');   // nom technique utilisé comme clé dans `letters.data`
            $table->string('label');  // libellé affiché dans le formulaire
            $table->enum('type', ['text', 'textarea', 'email', 'tel', 'date', 'select', 'number', 'address', 'file', 'richtext']);
            $table->boolean('required')->default(false);
            $table->string('placeholder')->nullable();
            $table->json('options')->nullable(); // pour les champs "select"
            $table->boolean('half_width')->default(false);
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->unique(['template_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('template_fields');
    }
};