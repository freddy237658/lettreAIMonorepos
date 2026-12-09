<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    use HasFactory;

    protected $fillable = [
        'code', 'name', 'price_xaf', 'price_eur', 'monthly_credits',
        'features', 'is_highlighted', 'is_active', 'position',
    ];

    protected function casts(): array
    {
        return [
            'features' => 'array',
            'is_highlighted' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

        // Dans les URL, un plan se désigne par son code : /admin/plans/premium (et non /admin/plans/2).
    public function getRouteKeyName(): string
    {
        return 'code';
    }
}