<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdatePlanRequest;
use App\Http\Resources\Admin\AdminPlanResource;
use App\Models\AuditLog;
use App\Models\Plan;

class PlanController extends Controller
{
    /** GET /api/admin/plans : tous les plans (même inactifs) avec leur nombre d'abonnés actifs. */
    public function index()
    {
        // "subscriptions as subscribers_count" : compte les abonnements ACTIFS de chaque plan en une seule requête.
        $plans = Plan::withCount(['subscriptions as subscribers_count' => fn ($query) => $query->active()])
            ->orderBy('position')
            ->get();

        return AdminPlanResource::collection($plans);
    }

    /** PUT /api/admin/plans/{code} */
    public function update(UpdatePlanRequest $request, Plan $plan)
    {
        $data = $request->validated();

        // L'API parle en euros (10.99), la base stocke des centimes (1099) : pas de virgule flottante en base.
        if (array_key_exists('price_eur', $data)) {
            $data['price_eur'] = (int) round($data['price_eur'] * 100);
        }

        $plan->update($data);

        // Piste d'audit : on garde QUELS champs ont changé, pas les valeurs sensibles.
        AuditLog::record('plan.updated', $plan, ['changes' => array_keys($plan->getChanges())]);

        $plan->loadCount(['subscriptions as subscribers_count' => fn ($query) => $query->active()]);

        return new AdminPlanResource($plan);
    }
}