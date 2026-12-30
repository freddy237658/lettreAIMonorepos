<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class NotificationController extends Controller
{
    public function __construct(private NotificationService $notifications) {}

    /** Diffuse une notification à tous, aux abonnés ou aux comptes gratuits. */
    public function broadcast(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'text' => ['required', 'string', 'max:1000'],
            'type' => ['required', Rule::in(['info', 'template', 'security', 'success'])],
            'audience' => ['required', Rule::in(NotificationService::AUDIENCES)],
            'link' => ['nullable', 'string', 'max:200'],
        ]);

        $result = $this->notifications->broadcast($data['type'], $data['title'], $data['text'], $data['audience'], $data['link'] ?? null);

        return response()->json(['data' => $result + ['title' => $data['title']]], 201);
    }

    /** Historique des 20 dernières diffusions (une ligne par diffusion, pas par destinataire). */
    public function broadcasts()
    {
        $rows = AppNotification::query()
            ->whereNotNull('batch')
            ->selectRaw('batch, MIN(title) AS title, MIN(text) AS text, MIN(type) AS type, COUNT(*) AS recipients, SUM(CASE WHEN `read` = 1 THEN 1 ELSE 0 END) AS read_count, MAX(created_at) AS sent_at')
            ->groupBy('batch')
            ->orderByDesc('sent_at')
            ->limit(20)
            ->get()
            ->map(fn ($r) => [
                'batch' => $r->batch, 'title' => $r->title, 'text' => $r->text, 'type' => $r->type,
                'recipients' => (int) $r->recipients, 'reads' => (int) $r->read_count, 'sentAt' => $r->sent_at,
            ]);

        return response()->json(['data' => $rows]);
    }
}
