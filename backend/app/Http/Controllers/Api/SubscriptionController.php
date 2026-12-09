<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SubscriptionStateResource;
use App\Services\SubscriptionService;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    public function __construct(private readonly SubscriptionService $subscriptions) {}

    /** GET /api/subscription : mon plan, mon abonnement et mes crédits. */
    public function show(Request $request)
    {
        return new SubscriptionStateResource($request->user());
    }

    /** POST /api/subscription/cancel : arrête le renouvellement (l'accès dure jusqu'à la fin de la période). */
    public function cancel(Request $request)
    {
        $this->subscriptions->cancelAtPeriodEnd($request->user());

        return new SubscriptionStateResource($request->user());
    }
}