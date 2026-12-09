<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateCreditCostsRequest;
use App\Models\AuditLog;
use App\Models\Setting;
use App\Services\CreditService;

class CreditCostController extends Controller
{
    public function __construct(private readonly CreditService $credits) {}

    public function show()
    {
        return response()->json(['data' => $this->credits->costs()]);
    }

    public function update(UpdateCreditCostsRequest $request)
    {
        $changes = array_map('intval', $request->validated());

        // On fusionne avec les tarifs actuels : modifier "generate" ne touche pas aux quatre autres.
        Setting::putValue('ai.credit_costs', array_merge($this->credits->costs(), $changes));

        AuditLog::record('settings.credit_costs_updated', null, $changes);

        return response()->json(['data' => $this->credits->costs()]);
    }
}