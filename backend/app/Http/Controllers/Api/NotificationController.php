<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationResource;
use App\Models\AppNotification;
use Illuminate\Http\Request;

/** La cloche de l'utilisateur connecté. Chaque requête est filtrée sur SON user_id : jamais celles d'un autre. */
class NotificationController extends Controller
{
    private function mine(Request $request)
    {
        return AppNotification::where('user_id', $request->user()->id);
    }

    public function index(Request $request)
    {
        $query = $this->mine($request)->latest('id');
        if ($request->boolean('unread')) {
            $query->where('read', false);
        }

        $page = $query->paginate(min($request->integer('per_page', 20), 50));

        return NotificationResource::collection($page)->additional([
            'unreadCount' => $this->mine($request)->where('read', false)->count(),
        ]);
    }

    public function unreadCount(Request $request)
    {
        return response()->json(['count' => $this->mine($request)->where('read', false)->count()]);
    }

    public function markRead(Request $request, int $id)
    {
        $n = $this->mine($request)->findOrFail($id);
        if (! $n->read) {
            $n->update(['read' => true, 'read_at' => now()]);
        }

        return new NotificationResource($n);
    }

    public function markAllRead(Request $request)
    {
        $this->mine($request)->where('read', false)->update(['read' => true, 'read_at' => now()]);

        return response()->json(['count' => 0]);
    }

    public function destroy(Request $request, int $id)
    {
        $this->mine($request)->findOrFail($id)->delete();

        return response()->noContent();
    }
}
