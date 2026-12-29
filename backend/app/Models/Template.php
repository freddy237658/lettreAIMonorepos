<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Template extends Model
{
    use HasFactory;

    protected $fillable = [
        'letter_type_id', 'name', 'slug', 'description', 'layout', 'design', 'preview_path',
        'is_premium', 'is_popular', 'is_active', 'status', 'published_at',
        'usage_count', 'rating', 'rating_count',
    ];

    public const STATUS_DRAFT = 'draft';
    public const STATUS_PUBLISHED = 'published';

    protected function casts(): array
    {
        return [
            'is_premium' => 'boolean',
            'is_popular' => 'boolean',
            'is_active' => 'boolean',
            'rating' => 'decimal:1',
            // JSON <-> tableau PHP automatiquement. Sans ce cast, `design` revenait en simple
            // chaîne de caractères et `(array) $template->design` donnait un tableau cassé.
            'design' => 'array',
            'published_at' => 'datetime',
        ];
    }

    /** Modèles visibles par les utilisateurs : publiés ET actifs (is_active = « non archivé »). */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_active', true)->where('status', self::STATUS_PUBLISHED);
    }

    public function isPublished(): bool
    {
        return $this->is_active && $this->status === self::STATUS_PUBLISHED;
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