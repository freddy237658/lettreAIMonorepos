<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = ['key', 'value'];

    protected function casts(): array
    {
        // JSON <-> tableau PHP automatiquement. On ne range ici que des tableaux.
        return ['value' => 'array'];
    }

    public static function getValue(string $key, array $default = []): array
    {
        return static::where('key', $key)->first()?->value ?? $default;
    }

    public static function putValue(string $key, array $value): void
    {
        // updateOrCreate : met à jour la ligne si la clé existe, la crée sinon.
        static::updateOrCreate(['key' => $key], ['value' => $value]);
    }
}