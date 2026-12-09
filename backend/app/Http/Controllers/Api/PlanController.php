<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PlanResource;
use App\Models\Plan;

class PlanController extends Controller
{
    /** GET /api/plans : public, alimente la page Tarifs (Pricing.tsx). */
    public function index()
    {
        return PlanResource::collection(
            Plan::where('is_active', true)->orderBy('position')->get()
        );
    }
}