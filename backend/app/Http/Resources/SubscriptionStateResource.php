<?php

namespace App\Http\Resources;

use App\Services\CreditService;
use App\Services\SubscriptionService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubscriptionStateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->resource;

        // app(...) demande un service au conteneur de Laravel, comme le ferait un constructeur.
        $subscriptions = app(SubscriptionService::class);

        $subscription = $subscriptions->activeSubscription($user);
        $plan = $subscription?->plan ?? $subscriptions->freePlan();

        return [
            'plan' => new PlanResource($plan),
            'subscription' => $subscription ? new SubscriptionResource($subscription) : null,
            'credits' => [
                'balance' => app(CreditService::class)->balanceFor($user), // null = illimité
                'unlimited' => $user->hasUnlimitedCredits(),
                'monthlyAllowance' => $plan->monthly_credits,
            ],
        ];
    }
}