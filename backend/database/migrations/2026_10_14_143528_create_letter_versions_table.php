<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('letter_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('letter_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('number');
            $table->string('label')->nullable();
            $table->longText('content');
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['letter_id', 'number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('letter_versions');
    }
};