<?php

namespace App\Services\Payments;

use App\Events\PaymentSucceeded;
use App\Exceptions\PaymentProviderException;
use App\Models\AuditLog;
use App\Models\Payment;
use App\Models\PaymentWebhookEvent;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\CreditService;
use App\Services\SubscriptionService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class PaymentService
{
    public function __construct(
        private readonly PaymentManager $payments,
        private readonly SubscriptionService $subscriptions,
        private readonly CreditService $credits,
    ) {}

    /** Montant à payer, calculé côté serveur à partir du plan : le client n'envoie jamais de prix. */
    public function amountForPlan(Plan $plan, string $cycle, string $currency): int
    {
        $monthly = $currency === 'EUR' ? $plan->price_eur : $plan->price_xaf;

        if ($cycle !== 'annuel') {
            return $monthly;
        }

        // Annuel : 12 mois avec la remise de config/billing.php (-20 %).
        return (int) round($monthly * 12 * (1 - (float) config('billing.annual_discount')));
    }

    /**
     * Ouvre un paiement « en attente » et le transmet au prestataire.
     * $data vient de InitiatePaymentRequest::validated() : il ne contient QUE les champs autorisés.
     */
    public function initiate(User $user, array $data, ?string $idempotencyKey = null): Payment
    {
        // Idempotence : si le client rejoue la même requête (double clic, coupure réseau),
        // on renvoie le paiement déjà créé au lieu d'en ouvrir un second.
        if ($idempotencyKey !== null) {
            $existing = Payment::where('user_id', $user->id)->where('idempotency_key', $idempotencyKey)->first();

            if ($existing) {
                return $existing;
            }
        }

        $kind = $data['kind'];
        $currency = $data['currency'];
        $cycle = $data['billing_cycle'] ?? 'mensuel';
        $plan = null;
        $credits = null;

        if ($kind === 'subscription') {
            $plan = Plan::where('code', $data['plan'])->where('is_active', true)->firstOrFail();
            $amount = $this->amountForPlan($plan, $cycle, $currency);
            $label = "Abonnement {$plan->name} (".($cycle === 'annuel' ? 'annuel' : 'mensuel').')';
        } else {
            $pack = config("billing.credit_packs.{$data['pack']}");
            $credits = $pack['credits'];
            $amount = $currency === 'EUR' ? $pack['price_eur'] : $pack['price_xaf'];
            $label = "Pack {$credits} crédits";
            $cycle = null;
        }

        if ($amount <= 0) {
            throw ValidationException::withMessages(['currency' => ["Ce produit n'a pas de prix défini dans cette devise."]]);
        }

        $provider = $this->payments->providerForMethod($data['method'])
            ?? throw new PaymentProviderException('Moyen de paiement indisponible.');

        try {
            $payment = Payment::create([
                // Notre référence est créée AVANT d'appeler le prestataire (voir la migration).
                'reference' => 'LAI-'.strtoupper((string) Str::ulid()),
                'user_id' => $user->id,
                'plan_id' => $plan?->id,
                'kind' => $kind,
                'label' => $label,
                'billing_cycle' => $cycle,
                'credits' => $credits,
                'amount' => $amount,
                'currency' => $currency,
                'method' => $data['method'],
                'provider' => $provider->name(),
                'status' => 'en_attente',
                'idempotency_key' => $idempotencyKey,
            ]);
        } catch (UniqueConstraintViolationException $e) {
            // Deux requêtes simultanées avec la même clé : la base en a laissé passer une seule.
            if ($idempotencyKey === null) {
                throw $e;
            }

            return Payment::where('user_id', $user->id)->where('idempotency_key', $idempotencyKey)->firstOrFail();
        }

        try {
            // Le numéro de téléphone passe au prestataire mais n'est JAMAIS enregistré chez nous.
            $initiation = $provider->initiate($payment, ['phone' => $data['phone'] ?? null, 'user' => $user]);
        } catch (PaymentProviderException $e) {
            $payment->update(['status' => 'echoue', 'failure_reason' => 'provider_unavailable']);
            throw $e;
        }

        $payment->update([
            'provider_reference' => $initiation->providerReference,
            'checkout_url' => $initiation->checkoutUrl,
            'instructions' => $initiation->instructions,
        ]);

        return $payment;
    }

    /**
     * Traite un webhook. Renvoie : paid | failed | refunded | ignored | mismatch | duplicate.
     * C'est ICI, et nulle part ailleurs, qu'un paiement devient « payé ».
     */
    public function handleWebhook(string $providerName, Request $request): string
    {
        // Prestataire inconnu ou non configuré (ex. sandbox en production) : 404.
        $provider = $this->payments->provider($providerName) ?? abort(404);

        // Vérifie la signature. Lève InvalidWebhookException (401) si elle ne correspond pas.
        $event = $provider->parseWebhook($request);

        // Journal + anti-doublon : event_id est UNIQUE. Préfixé du prestataire pour que deux
        // prestataires ne puissent jamais se marcher dessus.
        $key = $providerName.':'.$event->eventId;

        try {
            $log = PaymentWebhookEvent::create([
                'provider' => $providerName,
                'event_id' => $key,
                'event_type' => $event->type,
                'payload' => $event->toLog(),
                'status' => 'recu',
            ]);
        } catch (UniqueConstraintViolationException) {
            $log = PaymentWebhookEvent::where('event_id', $key)->firstOrFail();

            // Déjà traité (ou en cours de traitement) : on répond « reçu » sans rien refaire.
            if ($log->status !== 'erreur') {
                return 'duplicate';
            }

            // La fois précédente a échoué : le prestataire réessaie, on retraite l'événement.
            $log->update(['status' => 'recu', 'error_message' => null]);
        }

        $payment = Payment::where('reference', $event->reference)->first();

        if (! $payment) {
            $log->update(['status' => 'ignore', 'error_message' => 'Paiement inconnu.']);

            return 'ignored'; // on répond 200 : inutile que le prestataire réessaie
        }

        $log->update(['payment_id' => $payment->id]);

        try {
            // Transaction : le passage à « payé » ET l'activation de l'abonnement réussissent ensemble,
            // ou ne se font pas du tout. Jamais « payé » sans abonnement.
            $outcome = DB::transaction(fn () => $this->apply($payment, $event));
        } catch (Throwable $e) {
            $log->update(['status' => 'erreur', 'error_message' => Str::limit($e->getMessage(), 500)]);

            throw $e; // 500 : le prestataire réessaiera
        }

        $log->update([
            'status' => match ($outcome) {
                'ignored' => 'ignore',
                'mismatch' => 'erreur',
                default => 'traite',
            },
            'error_message' => $outcome === 'mismatch' ? 'Montant ou devise différents de la commande.' : null,
        ]);

        return $outcome;
    }

    private function apply(Payment $payment, WebhookEvent $event): string
    {
        // Verrou sur la ligne : deux webhooks simultanés pour le même paiement passent l'un après l'autre.
        $payment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();

        return match ($event->type) {
            'succeeded' => $this->applySuccess($payment, $event),
            'failed' => $this->applyFailure($payment, $event),
            'refunded' => $this->applyRefund($payment),
            default => 'ignored',
        };
    }

    private function applySuccess(Payment $payment, WebhookEvent $event): string
    {
        // On ne confirme que ce qui est « en attente » : un paiement déjà payé, échoué ou remboursé
        // ne rouvre pas (et un second « succès » ne crée donc jamais un second abonnement).
        if ($payment->status !== 'en_attente') {
            return 'ignored';
        }

        // Le montant payé doit être EXACTEMENT celui de NOTRE commande.
        if ($event->amount !== $payment->amount || $event->currency !== $payment->currency) {
            $payment->update(['status' => 'echoue', 'failure_reason' => 'amount_mismatch']);

            return 'mismatch';
        }

        $payment->update(['status' => 'paye', 'paid_at' => now()]);
        $this->fulfill($payment);

        return 'paid';
    }

    private function applyFailure(Payment $payment, WebhookEvent $event): string
    {
        if ($payment->status !== 'en_attente') {
            return 'ignored';
        }

        $payment->update(['status' => 'echoue', 'failure_reason' => $event->failureReason ?? 'declined']);
        app(\App\Services\NotificationService::class)->notify($payment->user_id, 'payment', 'Paiement refusé', 'Votre paiement n\'a pas abouti. Aucun montant n\'a été débité : vous pouvez réessayer.', '/tarifs');

        return 'failed';
    }

    private function applyRefund(Payment $payment): string
    {
        if ($payment->status !== 'paye') {
            return 'ignored';
        }

        $payment->update(['status' => 'rembourse']);
        app(\App\Services\NotificationService::class)->notify($payment->user_id, 'payment', 'Paiement remboursé', 'Votre paiement a été remboursé.', '/app/mon-compte');

        // Abonnement remboursé : on coupe l'accès qu'il donnait (s'il est encore actif).
        if ($payment->subscription_id) {
            $subscription = Subscription::find($payment->subscription_id);

            if ($subscription && $subscription->status === 'actif') {
                $subscription->update([
                    'status' => 'annule',
                    'cancelled_at' => $subscription->cancelled_at ?? now(),
                    'ends_at' => now(),
                ]);
            }
        }

        // Un pack de crédits remboursé n'est PAS repris automatiquement : à traiter par un admin.
        // La trace d'audit sert de rappel.
        AuditLog::record('payment.refunded', $payment, ['kind' => $payment->kind]);

        return 'refunded';
    }

    /** Livre ce que le client a payé. Appelée uniquement depuis applySuccess, dans la transaction. */
    private function fulfill(Payment $payment): void
    {
        $user = $payment->user;

        if ($payment->kind === 'credit_pack') {
            // La référence "payment:ID" est unique : même rejoué, le pack ne crédite qu'une fois.
            $this->credits->grant($user, (int) $payment->credits, 'achat', $payment->label, "payment:{$payment->id}");
        } else {
            $plan = $payment->plan ?? throw new RuntimeException('Plan introuvable pour ce paiement.');
            $cycle = $payment->billing_cycle ?? 'mensuel';

            // Renouvellement du MÊME plan : la nouvelle période s'ajoute à la fin de l'actuelle,
            // l'utilisateur ne perd pas les jours déjà payés. Autre plan : il démarre tout de suite.
            $current = $this->subscriptions->activeSubscription($user);
            $base = ($current && $current->plan_id === $plan->id && $current->ends_at) ? $current->ends_at->copy() : now();
            $endsAt = $cycle === 'annuel' ? $base->addYear() : $base->addMonth();

            $subscription = $this->subscriptions->activate($user, $plan, $cycle, 'payment', $endsAt);
            $payment->update(['subscription_id' => $subscription->id]);
        }

        app(\App\Services\NotificationService::class)->notify(
            $user, 'payment', 'Paiement confirmé',
            $payment->kind === 'credit_pack' ? "Votre pack « {$payment->label} » a été crédité sur votre compte." : "Votre abonnement est actif : {$payment->label}.",
            '/app/mon-compte'
        );

        PaymentSucceeded::dispatch($payment);
    }
}