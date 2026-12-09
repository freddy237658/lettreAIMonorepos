<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AdminPaymentResource;
use App\Models\Payment;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    /** GET /api/admin/payments?status=&method=&search=&per_page= : alimente AdminPayments.tsx. */
    public function index(Request $request)
    {
        $query = Payment::query()->with(['user:id,first_name,name,email', 'plan:id,code']);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($method = $request->query('method')) {
            $query->where('method', $method);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('reference', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('email', 'like', "%{$search}%"));
            });
        }

        $perPage = min((int) $request->query('per_page', 20), 100);

        // Totaux en deux requêtes d'agrégation : revenus par devise (paiements « paye ») et nombre par statut.
        $revenue = Payment::where('status', 'paye')->selectRaw('currency, SUM(amount) AS total')
            ->groupBy('currency')->pluck('total', 'currency')->map(fn ($v) => (int) $v);
        $counts = Payment::selectRaw('status, COUNT(*) AS n')
            ->groupBy('status')->pluck('n', 'status')->map(fn ($v) => (int) $v);

        return AdminPaymentResource::collection($query->latest('id')->paginate($perPage))
            ->additional(['summary' => ['revenue' => $revenue, 'counts' => $counts]]);
    }

    /** GET /api/admin/payments/{reference} : le paiement et le journal de ses webhooks. */
    public function show(Payment $payment)
    {
        return new AdminPaymentResource($payment->load(['user:id,first_name,name,email', 'plan:id,code', 'webhookEvents']));
    }
}