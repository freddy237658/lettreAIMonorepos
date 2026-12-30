<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'role_id', 'name', 'first_name', 'email', 'password', 'phone',
        'country', 'city', 'address', 'profession', 'institution',
        'photo_path', 'signature_path', 'locale', 'theme', 'default_font',
        'default_letter_format', 'notify_letters', 'notify_credits', 'notify_news',
        'credits_balance',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'notify_letters' => 'boolean',
            'notify_credits' => 'boolean',
            'notify_news' => 'boolean',
        ];
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function letters(): HasMany
    {
        return $this->hasMany(Letter::class);
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    public function appNotifications(): HasMany
    {
        return $this->hasMany(AppNotification::class);
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }



    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function notifications_app(): HasMany
    {
        return $this->hasMany(AppNotification::class);
    }

    public function creditTransactions(): HasMany
    {
        return $this->hasMany(CreditTransaction::class);
    }

    public function supportTickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class);
    }

    public function aiGenerations(): HasMany
    {
        return $this->hasMany(AiGeneration::class);
    }

    public function isAdmin(): bool
    {
        return $this->role?->name === 'admin';
    }


        /**
     * Accès aux modèles Premium : admin, ou abonnement ACTIF à un plan autre que "gratuit".
     * (Aucun utilisateur n'est Premium tant que le Module 7 n'a pas créé les plans.)
     */
    public function hasPremiumAccess(): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return $this->hasActivePlan(fn ($query) => $query->where('code', '!=', 'gratuit'));
    }

    /** Générations illimitées : admin, ou plan sans plafond de crédits (monthly_credits = null). */
    public function hasUnlimitedCredits(): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return $this->hasActivePlan(fn ($query) => $query->whereNull('monthly_credits'));
    }

    /**
     * Cherche un abonnement actif, non expiré, dont le plan vérifie la condition donnée.
     * whereHas('plan', ...) = "dont la relation plan respecte cette condition".
     */
    private function hasActivePlan(\Closure $planConstraint): bool
    {
        return $this->subscriptions()
            ->where('status', 'actif')
            ->where(fn ($query) => $query->whereNull('ends_at')->orWhere('ends_at', '>', now()))
            ->whereHas('plan', $planConstraint)
            ->exists();
    }

        public function activeSubscription(): HasMany
    {
        // Même définition de "actif" que partout ailleurs (statut ET date de fin).
        return $this->subscriptions()->active();
    }
}