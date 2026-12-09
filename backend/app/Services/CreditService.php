<?php

namespace App\Services;

use App\Exceptions\InsufficientCreditsException;
use App\Models\CreditTransaction;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Seul endroit de l'application qui modifie le solde de crédits.
 * Chaque mouvement est écrit dans credit_transactions : le solde peut toujours
 * être expliqué ligne par ligne (la somme des mouvements égale le solde).
 */
class CreditService
{
    /** Tarifs IA : valeurs par défaut de config/ai.php, surchargées par ce que l'admin a enregistré. */
    public function costs(): array
    {
        $defaults = config('ai.credit_costs', []);
        $stored = Setting::getValue('ai.credit_costs');

        // array_intersect_key : on ignore toute clé inconnue stockée en base.
        return array_map('intval', array_merge($defaults, array_intersect_key($stored, $defaults)));
    }

    public function costFor(string $task): int
    {
        return $this->costs()[$task] ?? 1;
    }

    /** Solde à afficher. null = illimité. */
    public function balanceFor(User $user): ?int
    {
        if ($user->hasUnlimitedCredits()) {
            return null;
        }

        return (int) User::whereKey($user->id)->value('credits_balance');
    }

    /**
     * Débite $amount crédits. Renvoie le montant réellement débité (0 si illimité).
     *
     * @throws InsufficientCreditsException si le solde est trop bas
     */
    public function charge(User $user, int $amount, string $description, string $reference): int
    {
        if ($amount <= 0 || $user->hasUnlimitedCredits()) {
            return 0;
        }

        DB::transaction(function () use ($user, $amount, $description, $reference) {
            // Verrou : une 2e requête simultanée attend, puis lit le solde à jour.
            $locked = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            if ($locked->credits_balance < $amount) {
                throw new InsufficientCreditsException($locked->credits_balance, $amount);
            }

            $newBalance = $locked->credits_balance - $amount;
            $locked->update(['credits_balance' => $newBalance]);

            CreditTransaction::create([
                'user_id' => $user->id,
                'type' => 'consommation',
                'amount' => -$amount,
                'balance_after' => $newBalance,
                'description' => $description,
                'reference' => $reference,
            ]);
        });

        return $amount;
    }

    /** Rend des crédits (échec de l'IA). */
    public function refund(User $user, int $amount, string $description, string $reference): void
    {
        if ($amount <= 0) {
            return;
        }

        $this->grant($user, $amount, 'remboursement', $description, $reference);
    }

    /**
     * Ajoute des crédits et écrit le mouvement. Sert aux remboursements, aux gestes de
     * l'admin et (Module 8) aux achats de packs.
     * Idempotent : une référence déjà utilisée ne crédite pas une 2e fois.
     */
    public function grant(User $user, int $amount, string $type, string $description, ?string $reference = null): CreditTransaction
    {
        return DB::transaction(function () use ($user, $amount, $type, $description, $reference) {
            $locked = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            if ($reference !== null && ($existing = CreditTransaction::where('reference', $reference)->first())) {
                return $existing; // opération déjà enregistrée : on la renvoie telle quelle
            }

            $newBalance = $locked->credits_balance + $amount;
            $locked->update(['credits_balance' => $newBalance]);

            return CreditTransaction::create([
                'user_id' => $user->id,
                'type' => $type,
                'amount' => $amount,
                'balance_after' => $newBalance,
                'description' => $description,
                'reference' => $reference,
            ]);
        });
    }

    /**
     * Remet le solde à $target SI il est en dessous (recharge mensuelle). Renvoie le nombre de
     * crédits ajoutés (0 si rien à faire). Un solde plus élevé (crédits achetés) n'est jamais réduit.
     */
    public function topUpTo(User $user, int $target, string $description, string $reference): int
    {
        return DB::transaction(function () use ($user, $target, $description, $reference) {
            $locked = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            if ($locked->credits_balance >= $target || CreditTransaction::where('reference', $reference)->exists()) {
                return 0;
            }

            $missing = $target - $locked->credits_balance;
            $locked->update(['credits_balance' => $target]);

            CreditTransaction::create([
                'user_id' => $user->id,
                'type' => 'attribution',
                'amount' => $missing,
                'balance_after' => $target,
                'description' => $description,
                'reference' => $reference,
            ]);

            return $missing;
        });
    }
}