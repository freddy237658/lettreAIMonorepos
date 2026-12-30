<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\GrantSubscriptionRequest;
use App\Http\Resources\SubscriptionStateResource;
use App\Models\AuditLog;
use App\Models\Plan;
use App\Models\User;
use App\Services\SubscriptionService;
use Illuminate\Support\Carbon;

class UserSubscriptionController extends Controller
{
    public function __construct(private readonly SubscriptionService $subscriptions) {}

    /** POST /api/admin/users/{user}/subscription : attribue (ou change) le plan d'un utilisateur. */
    public function store(GrantSubscriptionRequest $request, User $user)
    {
        $plan = Plan::where('code', $request->input('plan'))->firstOrFail();
        $cycle = $request->input('billing_cycle') ?? 'mensuel';

        $subscription = $this->subscriptions->activate(
            user: $user,
            plan: $plan,
            cycle: $cycle,
            source: 'admin', // on saura toujours que ce n'est pas un paiement
            endsAt: $request->filled('ends_at') ? Carbon::parse($request->input('ends_at')) : null,
        );

        app(\App\Services\NotificationService::class)->notify($user, 'success', 'Abonnement activé', "Votre plan {$plan->name} a été activé.", '/app/mon-compte');

        AuditLog::record('subscription.granted', $user, [
            'plan' => $plan->code,
            'cycle' => $cycle,
            'subscription_id' => $subscription->id,
        ]);

        // 201 : une ressource vient d'être créée.
        return (new SubscriptionStateResource($user))->response()->setStatusCode(201);
    }

    /** DELETE /api/admin/users/{user}/subscription : coupe l'accès immédiatement. */
    public function destroy(User $user)
    {
        $subscription = $this->subscriptions->revokeNow($user);

        AuditLog::record('subscription.revoked', $user, ['subscription_id' => $subscription->id]);

        return new SubscriptionStateResource($user);
    }
}