<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AiUsage extends Model
{
    use HasFactory;

    protected $fillable = [
        'date', 'provider', 'calls_count', 'success_count',
        'error_count', 'avg_latency_ms',
    ];

    protected function casts(): array
    {
        return ['date' => 'date'];
    }
}