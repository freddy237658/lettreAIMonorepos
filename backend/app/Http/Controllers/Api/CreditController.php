<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CreditTransactionResource;
use Illuminate\Http\Request;

class CreditController extends Controller
{
    /** GET /api/credits/transactions : MON historique de crédits, du plus récent au plus ancien. */
    public function index(Request $request)
    {
        return CreditTransactionResource::collection(
            // On part toujours de $request->user() : jamais d'id envoyé par le client.
            $request->user()->creditTransactions()->latest('id')->paginate(20)
        );
    }
}