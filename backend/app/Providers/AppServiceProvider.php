<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {

        RateLimiter::for('pdf', function (Request $request) {
            return Limit::perMinute(20)->by($request->user()?->id ?: $request->ip());
        });

        ResetPassword::createUrlUsing(function ($user, string $token) {
            return config('app.frontend_url')
                .'/reinitialiser-mot-de-passe?token='.$token
                .'&email='.urlencode($user->email);
        });

        // Limiteur nommé "ai", utilisé dans les routes par ->middleware('throttle:ai').
        // by(...) : le compteur est propre à chaque utilisateur (ou à l'IP si non connecté).
        RateLimiter::for('ai', function (Request $request) {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });

                // Ouverture de paiement : 10 par minute et par utilisateur (évite de harceler le prestataire).
        RateLimiter::for('payments', function (Request $request) {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });

        // Webhooks : appelés par des serveurs, donc limités par adresse IP, avec une marge confortable.
        RateLimiter::for('webhooks', function (Request $request) {
            return Limit::perMinute(120)->by($request->ip());
        });
    }
}