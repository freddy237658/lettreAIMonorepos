<?php

namespace App\Console\Commands;

use App\Services\SubscriptionService;
use Illuminate\Console\Command;

class ExpireSubscriptions extends Command
{
    protected $signature = 'subscriptions:expire';

    protected $description = 'Marque comme expirés les abonnements dont la date de fin est dépassée';

    // Laravel injecte le service dans handle() : pas besoin de le construire soi-même.
    public function handle(SubscriptionService $subscriptions): int
    {
        $count = $subscriptions->expireDue();
        $this->info("{$count} abonnement(s) expiré(s).");

        return self::SUCCESS;
    }
}