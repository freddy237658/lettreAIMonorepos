<?php

namespace App\Services;

use App\Exceptions\SubscriptionStateException;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/**
 * Toute la logique d'abonnement. Le Module 8 (paiements) l'appellera depuis le
 * webhook de confirmation : c'est ici, et nulle part ailleurs, qu'un abonnement naît.
 */
class SubscriptionService
{
    public function __construct(private readonly CreditService $credits) {}

    public function freePlan(): Plan
    {
        // Si ça échoue : lancez « php artisan db:seed --class=PlanSeeder ».
        return Plan::where('code', 'gratuit')->firstOrFail();
    }

    public function activeSubscription(User $user): ?Subscription
    {
        return $user->subscriptions()->active()->with('plan')->latest('id')->first();
    }

    /** Plan effectif : celui de l'abonnement actif, sinon le plan gratuit. */
    public function currentPlan(User $user): Plan
    {
        return $this->activeSubscription($user)?->plan ?? $this->freePlan();
    }

    /**
     * Active $plan pour $user. Un abonnement déjà en cours est REMPLACÉ immédiatement
     * (sans prorata pour l'instant).
     *
     * @param  string  $source  "payment" ou "admin"
     * @param  CarbonInterface|null  $endsAt  date de fin forcée (sinon +1 mois ou +1 an)
     */
    public function activate(User $user, Plan $plan, string $cycle = 'mensuel', string $source = 'payment', ?CarbonInterface $endsAt = null): Subscription
    {
        return DB::transaction(function () use ($user, $plan, $cycle, $source, $endsAt) {
            // Verrou : deux activations simultanées pour le même utilisateur passent l'une après l'autre,
            // il ne peut donc jamais exister deux abonnements actifs.
            User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            foreach ($user->subscriptions()->where('status', 'actif')->get() as $old) {
                $old->update([
                    'status' => 'annule',
                    'cancelled_at' => $old->cancelled_at ?? now(),
                    'ends_at' => now(),
                ]);
            }

            $starts = now();
            $ends = $endsAt ?? ($cycle === 'annuel' ? $starts->copy()->addYear() : $starts->copy()->addMonth());

            $subscription = Subscription::create([
                'user_id' => $user->id,
                'plan_id' => $plan->id,
                'billing_cycle' => $cycle,
                'status' => 'actif',
                'source' => $source,
                'starts_at' => $starts,
                'ends_at' => $ends,
            ]);

            // Plan avec un nombre de crédits mensuel (pas illimité) : on remet le solde à niveau tout de suite.
            if ($plan->monthly_credits !== null) {
                $this->credits->topUpTo($user, $plan->monthly_credits, "Crédits du plan {$plan->name}", "sub:{$subscription->id}:activation");
            }

            return $subscription->load('plan');
        });
    }

    /** L'utilisateur résilie : plus de renouvellement, mais l'accès reste jusqu'à la date de fin. */
    public function cancelAtPeriodEnd(User $user): Subscription
    {
        $subscription = $this->activeSubscription($user)
            ?? throw new SubscriptionStateException('Aucun abonnement actif à résilier.', 'no_active_subscription');

        if ($subscription->cancelled_at !== null) {
            throw new SubscriptionStateException("Cet abonnement est déjà résilié ; il reste actif jusqu'à sa date de fin.", 'already_cancelled');
        }

        $subscription->update(['cancelled_at' => now()]);

        return $subscription;
    }

    /** L'admin coupe l'accès tout de suite. */
    public function revokeNow(User $user): Subscription
    {
        $subscription = $this->activeSubscription($user)
            ?? throw new SubscriptionStateException("Cet utilisateur n'a aucun abonnement actif.", 'no_active_subscription');

        $subscription->update([
            'status' => 'annule',
            'cancelled_at' => $subscription->cancelled_at ?? now(),
            'ends_at' => now(),
        ]);

        return $subscription;
    }

    /** Marque « expiré » les abonnements dont la date de fin est dépassée. Renvoie leur nombre. */
    public function expireDue(): int
    {
        return Subscription::where('status', 'actif')
            ->whereNotNull('ends_at')
            ->where('ends_at', '<=', now())
            ->update(['status' => 'expire']);
    }
}