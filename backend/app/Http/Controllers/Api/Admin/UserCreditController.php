<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\GrantCreditsRequest;
use App\Http\Resources\CreditTransactionResource;
use App\Models\AuditLog;
use App\Models\User;
use App\Services\CreditService;

class UserCreditController extends Controller
{
    public function __construct(private readonly CreditService $credits) {}

    /** POST /api/admin/users/{user}/credits : geste commercial, correction... */
    public function store(GrantCreditsRequest $request, User $user)
    {
        $transaction = $this->credits->grant(
            $user,
            (int) $request->input('amount'),
            'attribution',
            $request->input('description') ?: 'Crédits offerts par un administrateur',
        );

        AuditLog::record('credits.granted', $user, ['amount' => $transaction->amount]);

        return response()->json([
            'data' => [
                'balance' => $transaction->balance_after,
                'transaction' => new CreditTransactionResource($transaction),
            ],
        ], 201);
    }
}