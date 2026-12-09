<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Planification (§5.8 : "gestion des échéances et expiration").
Schedule::command('subscriptions:expire')->hourly();
Schedule::command('credits:refill')->monthlyOn(1, '00:10'); // le 1er de chaque mois