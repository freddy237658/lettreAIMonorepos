<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('first_name')->nullable()->after('name');
            $table->foreignId('role_id')->nullable()->after('id')->constrained('roles')->nullOnDelete();
            $table->string('phone')->nullable()->after('email');
            $table->string('country')->nullable();
            $table->string('city')->nullable();
            $table->string('address')->nullable();
            $table->string('profession')->nullable();
            $table->string('institution')->nullable();
            $table->string('photo_path')->nullable();
            $table->string('signature_path')->nullable();
            $table->string('locale', 5)->default('fr');
            $table->string('theme')->default('clair');
            $table->string('default_font')->default('sans');
            $table->string('default_letter_format')->default('A4');
            $table->boolean('notify_letters')->default(true);
            $table->boolean('notify_credits')->default(true);
            $table->boolean('notify_news')->default(false);
            $table->unsignedInteger('credits_balance')->default(5);
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('role_id');
            $table->dropColumn([
                'first_name', 'phone', 'country', 'city', 'address',
                'profession', 'institution', 'photo_path', 'signature_path',
                'locale', 'theme', 'default_font', 'default_letter_format',
                'notify_letters', 'notify_credits', 'notify_news', 'credits_balance',
            ]);
            $table->dropSoftDeletes();
        });
    }
};