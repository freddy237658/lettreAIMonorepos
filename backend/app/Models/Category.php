<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'slug', 'icon', 'description', 'position', 'is_active', 'default_premium'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'default_premium' => 'boolean'];
    }

    public function letterTypes(): HasMany
    {
        return $this->hasMany(LetterType::class);
    }


    // Dit à Laravel : "pour cette classe, le binding par défaut dans les routes
// se fait sur la colonne 'slug', pas sur 'id'".
public function getRouteKeyName(): string
{
    return 'slug';
}


}
