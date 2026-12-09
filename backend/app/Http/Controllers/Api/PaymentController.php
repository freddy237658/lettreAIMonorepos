<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\InitiatePaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Payment;
use App\Services\Payments\PaymentService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PaymentController extends Controller
{
    public function __construct(private readonly PaymentService $payments) {}

    /**
     * POST /api/payments : ouvre un paiement. En-tête facultatif « Idempotency-Key » : une clé
     * unique générée par le frontend à chaque ouverture de la fenêtre de paiement.
     * Réponse 201 si créé, 200 si c'est un rejeu de la même clé (même résultat, pas de doublon).
     */
    public function store(InitiatePaymentRequest $request)
    {
        $key = $request->header('Idempotency-Key');

        if ($key !== null && (strlen($key) < 8 || strlen($key) > 64)) {
            throw ValidationException::withMessages(['idempotency_key' => ["L'en-tête Idempotency-Key doit faire entre 8 et 64 caractères."]]);
        }

        $payment = $this->payments->initiate($request->user(), $request->validated(), $key);

        return new PaymentResource($payment->load('plan'));
    }

    /** GET /api/payments : MON historique (onglet « Facturation »). */
    public function index(Request $request)
    {
        return PaymentResource::collection(
            $request->user()->payments()->with('plan:id,code')->latest('id')->paginate(20)
        );
    }

    /** GET /api/payments/{reference} : le frontend l'interroge régulièrement jusqu'à voir « paye ». */
    public function show(Request $request, Payment $payment)
    {
        // 404 (et non 403) pour le paiement d'un autre : on ne révèle même pas qu'il existe.
        abort_if($payment->user_id !== $request->user()->id, 404);

        return new PaymentResource($payment->load('plan'));
    }
}