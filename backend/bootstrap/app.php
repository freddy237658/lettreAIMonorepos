<?php

use App\Exceptions\InsufficientCreditsException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use App\Exceptions\SubscriptionStateException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Derrière Caddy puis Nginx (Docker) : on fait confiance aux en-têtes X-Forwarded-* pour connaître
        // le vrai protocole (https) et la vraie IP du visiteur (limiteurs de débit, journaux d'audit).
        $middleware->trustProxies(at: '*');

        $middleware->statefulApi();

        $middleware->alias([
            'admin' => \App\Http\Middleware\EnsureUserIsAdmin::class,
        ]);
    })


    ->withExceptions(function (Exceptions $exceptions) {
        // Situations normales, pas des bugs : on ne les écrit pas dans les logs d'erreurs.
        $exceptions->dontReport([
            InsufficientCreditsException::class,
            SubscriptionStateException::class,
        ]);
    })->create();