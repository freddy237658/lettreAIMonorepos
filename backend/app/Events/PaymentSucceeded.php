<?php

namespace App\Events;

use App\Models\Payment;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Annonce « un paiement vient d'être confirmé ». Personne n'y réagit encore ; le Module 9
 * (notifications) s'y abonnera pour envoyer « Paiement réussi » sans que ce module change.
 * ShouldDispatchAfterCommit : l'événement n'est diffusé qu'une fois la base réellement
 * enregistrée, jamais pour une transaction finalement annulée.
 */
class PaymentSucceeded implements ShouldDispatchAfterCommit
{
    use Dispatchable;

    public function __construct(public readonly Payment $payment) {}
}