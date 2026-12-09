<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Template extends Model
{
    use HasFactory;

    protected $fillable = [
        'letter_type_id', 'name', 'slug', 'description', 'layout', 'preview_path',
        'is_premium', 'is_popular', 'is_active', 'usage_count', 'rating', 'rating_count',
    ];

    protected function casts(): array
    {
        return [
            'is_premium' => 'boolean',
            'is_popular' => 'boolean',
            'is_active' => 'boolean',
            'rating' => 'decimal:1',
        ];
    }

    public function letterType(): BelongsTo
    {
        return $this->belongsTo(LetterType::class);
    }

    public function fields(): HasMany
    {
        return $this->hasMany(TemplateField::class)->orderBy('position');
    }

    public function letters(): HasMany
    {
        return $this->hasMany(Letter::class);
    }

    public function favoritedBy(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    // Dit à Laravel : "pour cette classe, le binding par défaut dans les routes
// se fait sur la colonne 'slug', pas sur 'id'".
public function getRouteKeyName(): string
{
    return 'slug';
}

}