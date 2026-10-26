<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TemplateField extends Model
{
    use HasFactory;

    protected $fillable = [
        'template_id', 'name', 'label', 'type', 'required',
        'placeholder', 'options', 'half_width', 'position',
    ];

    protected function casts(): array
    {
        return [
            'required' => 'boolean',
            'half_width' => 'boolean',
            'options' => 'array',
        ];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(Template::class);
    }
}