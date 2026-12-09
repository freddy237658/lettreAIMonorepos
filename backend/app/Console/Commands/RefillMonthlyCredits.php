<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\CreditService;
use App\Services\SubscriptionService;
use Illuminate\Console\Command;

class RefillMonthlyCredits extends Command
{
    protected $signature = 'credits:refill';

    protected $description = 'Remet à niveau les crédits mensuels des utilisateurs dont le plan en accorde';

    public function handle(CreditService $credits, SubscriptionService $subscriptions): int
    {
        $period = now()->format('Y-m'); // ex. "2026-11" : la référence change chaque mois
        $checked = 0;
        $topped = 0;

        // chunkById : on lit les utilisateurs par paquets de 200, sans tout charger en mémoire.
        User::where('status', 'actif')->chunkById(200, function ($users) use ($credits, $subscriptions, $period, &$checked, &$topped) {
            foreach ($users as $user) {
                if ($user->hasUnlimitedCredits()) {
                    continue; // admins et plans illimités : rien à recharger
                }

                $allowance = $subscriptions->currentPlan($user)->monthly_credits;

                if ($allowance === null) {
                    continue;
                }

                $checked++;

                // La référence "monthly:2026-11:42" est unique : relancer la commande ne recharge pas deux fois.
                if ($credits->topUpTo($user, $allowance, "Crédits mensuels ({$period})", "monthly:{$period}:{$user->id}") > 0) {
                    $topped++;
                }
            }
        });

        $this->info("{$checked} utilisateur(s) examiné(s), {$topped} rechargé(s) pour {$period}.");

        return self::SUCCESS;
    }
}