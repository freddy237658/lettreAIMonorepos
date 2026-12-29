<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TemplateResource;
use App\Models\Template;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    /**
     * GET /api/favorites — réutilise TemplateResource (déjà écrit au Module 3) :
     * pas besoin d'une Resource dédiée puisqu'un favori EST un modèle, on ne
     * fait que lister les modèles que l'utilisateur a mis de côté.
     */
    public function index(Request $request)
    {
        $templates = Template::whereHas('favoritedBy', function ($q) use ($request) {
            $q->where('user_id', $request->user()->id);
        })->published()->with('letterType.category')->get();

        return TemplateResource::collection($templates);
    }

    /**
     * POST /api/templates/{template}/favorite — bascule l'état favori/non-favori
     * en une seule route, comme le fait déjà toggleFavorite() côté frontend
     * (pas besoin de deux routes store/destroy séparées).
     */
    public function toggle(Request $request, Template $template)
    {
        $user = $request->user();

        $existing = $user->favorites()->where('template_id', $template->id)->first();

        if ($existing) {
            $existing->delete();
            $favorited = false;
        } else {
            $user->favorites()->create(['template_id' => $template->id]);
            $favorited = true;
        }

        return response()->json(['favorited' => $favorited]);
    }
}