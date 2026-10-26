<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Un middleware s'exécute AVANT que la requête n'atteigne le contrôleur.
// Son rôle : filtrer / bloquer certaines requêtes selon une condition.
// Ici : on coupe court si l'utilisateur connecté n'est pas admin,
// pour ne JAMAIS laisser le contrôleur s'exécuter dans ce cas.
class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        // isAdmin() est la méthode qu'on a déjà définie sur le modèle User
        // (elle compare $this->role?->name à 'admin').
        if (! $request->user() || ! $request->user()->isAdmin()) {
            abort(403, "Accès réservé à l'administration.");
        }

        // $next($request) veut dire : "tout est bon, laisse la requête continuer
        // vers le contrôleur". Si on ne l'appelle pas, la requête s'arrête ici.
        return $next($request);
    }
}