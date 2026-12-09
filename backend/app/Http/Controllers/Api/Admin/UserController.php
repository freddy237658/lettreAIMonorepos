<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateUserRoleRequest;
use App\Http\Resources\Admin\AdminUserResource;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    /**
     * Liste paginée des utilisateurs, avec recherche optionnelle.
     * Correspond à AdminUsers.tsx côté frontend.
     */
    public function index(Request $request)
    {
        $query = User::query()
            // with() précharge les relations en UNE seule requête supplémentaire,
            // au lieu de N requêtes (une par utilisateur) — c'est le "problème N+1",
            // un piège classique de performance avec Eloquent.
            ->with(['role', 'activeSubscription.plan'])
            ->withCount('letters'); // ajoute automatiquement 'letters_count'

        // ?search=jean filtre sur le nom OU l'email
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('first_name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // paginate() découpe automatiquement les résultats par pages de 20
        // et ajoute les métadonnées (page actuelle, total...) dans la réponse.
        $users = $query->latest()->paginate(20);

        return AdminUserResource::collection($users);
    }

    /**
     * Suspend un compte : il ne pourra plus se connecter (voir AuthController::login).
     * Route-model binding : Laravel retrouve automatiquement le User
     * correspondant à l'id dans l'URL (ex. PATCH /admin/users/42/suspend).
     */
    public function suspend(User $user)
    {
        $user->update(['status' => 'suspendu']);

        return new AdminUserResource($user->load(['role', 'activeSubscription.plan'])->loadCount('letters'));
    }

    public function reactivate(User $user)
    {
        $user->update(['status' => 'actif']);

        return new AdminUserResource($user->load(['role', 'activeSubscription.plan'])->loadCount('letters'));
    }

    /**
     * Change le rôle d'un utilisateur (utilisateur / premium / admin).
     */
    public function updateRole(UpdateUserRoleRequest $request, User $user)
    {
        $role = Role::where('name', $request->validated('role'))->firstOrFail();

        $user->update(['role_id' => $role->id]);

        return new AdminUserResource($user->load(['role', 'activeSubscription.plan'])->loadCount('letters'));
    }
}