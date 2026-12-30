<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\User;
use Illuminate\Support\Str;
use Throwable;

/**
 * Notifications internes (la cloche de l'application).
 *
 * Une notification appartient à UN utilisateur : lue/supprimée par lui sans effet sur les autres.
 * Une diffusion admin crée donc une ligne par destinataire, reliées par un même `batch`.
 *
 * Règle d'or : une notification est un confort. Une erreur ici ne doit JAMAIS faire échouer
 * l'action qui l'a déclenchée (un paiement, une inscription) : notify() avale et journalise l'erreur.
 */
class NotificationService
{
    public const TYPES = ['success', 'payment', 'info', 'security', 'template'];

    public const AUDIENCES = ['all', 'premium', 'free'];

    public function notify(User|int $user, string $type, string $title, string $text, ?string $link = null): ?AppNotification
    {
        try {
            return AppNotification::create([
                'user_id' => $user instanceof User ? $user->id : $user,
                'type' => $type,
                'title' => mb_substr($title, 0, 150),
                'text' => mb_substr($text, 0, 1000),
                'link' => $this->safeLink($link),
            ]);
        } catch (Throwable $e) {
            report($e);

            return null;
        }
    }

    /**
     * Diffuse à un public : all (tous les comptes actifs), premium (abonnement actif) ou free.
     *
     * @return array{batch: string, recipients: int}
     */
    public function broadcast(string $type, string $title, string $text, string $audience = 'all', ?string $link = null): array
    {
        $batch = (string) Str::uuid();
        $recipients = 0;
        $link = $this->safeLink($link);

        $query = User::query()->where('status', 'actif');
        if ($audience === 'premium') {
            $query->whereHas('subscriptions', fn ($q) => $q->where('status', 'actif'));
        } elseif ($audience === 'free') {
            $query->whereDoesntHave('subscriptions', fn ($q) => $q->where('status', 'actif'));
        }

        // Par paquets de 500 : jamais toute la table en mémoire, une seule requête d'insertion par paquet.
        $query->select('id')->chunkById(500, function ($users) use (&$recipients, $batch, $type, $title, $text, $link) {
            $now = now();
            AppNotification::insert($users->map(fn ($u) => [
                'user_id' => $u->id, 'type' => $type, 'title' => mb_substr($title, 0, 150), 'text' => mb_substr($text, 0, 1000),
                'link' => $link, 'read' => false, 'batch' => $batch, 'created_at' => $now, 'updated_at' => $now,
            ])->all());
            $recipients += $users->count();
        });

        return ['batch' => $batch, 'recipients' => $recipients];
    }

    /** Seuls les chemins internes (« /app/... ») sont acceptés : jamais d'URL externe ni de « javascript: ». */
    private function safeLink(?string $link): ?string
    {
        if ($link === null || $link === '') {
            return null;
        }

        return preg_match('#^/[A-Za-z0-9/_\-.?=&%]*$#', $link) && ! str_starts_with($link, '//') ? $link : null;
    }
}
