<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'reference', 'user_id', 'subscription_id', 'plan_id', 'label', 'kind', 'billing_cycle', 'credits',
        'amount', 'currency', 'method', 'provider', 'status', 'provider_reference',
        'checkout_url', 'instructions', 'paid_at', 'failure_reason', 'idempotency_key',
    ];

    protected function casts(): array
    {
        return ['paid_at' => 'datetime'];
    }

    // Dans les URL, un paiement se désigne par sa référence ("LAI-01J...") et non par son id :
    // une suite d'identifiants 1, 2, 3 se devine, une référence aléatoire non.
    public function getRouteKeyName(): string
    {
        return 'reference';
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function webhookEvents(): HasMany
    {
        return $this->hasMany(PaymentWebhookEvent::class);
    }
}