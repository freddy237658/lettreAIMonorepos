<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

abstract class Controller
{
    // Ce trait donne à TOUS les contrôleurs la méthode $this->authorize('view', $letter),
    // qui appelle la Policy. Depuis Laravel 11 il n'est plus inclus par défaut.
    use AuthorizesRequests;
}