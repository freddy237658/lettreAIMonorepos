<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\PlanResource;
use Illuminate\Http\Request;

// "extends PlanResource" : on réutilise le format public et on y AJOUTE les champs réservés à l'admin.
class AdminPlanResource extends PlanResource
{
    public function toArray(Request $request): array
    {
        return array_merge(parent::toArray($request), [
            'isActive' => $this->is_active,
            'position' => $this->position,
            'subscribersCount' => (int) ($this->subscribers_count ?? 0),
        ]);
    }
}