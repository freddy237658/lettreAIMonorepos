<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\CreditTransaction;
use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request)
    {
        $role = Role::where('name', 'utilisateur')->first();

        $user = User::create([
            'first_name' => $request->first_name,
            'name' => $request->last_name ?? '',
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role_id' => $role?->id,
            'country' => 'Cameroun',
            'credits_balance' => 5,
        ]);

        app(\App\Services\NotificationService::class)->notify($user, 'info', 'Bienvenue sur LettreAI', 'Vous avez 5 crédits offerts. Choisissez un modèle pour rédiger votre première lettre.', '/modeles');

        CreditTransaction::create([
            'user_id' => $user->id,
            'type' => 'attribution',
            'amount' => 5,
            'balance_after' => 5,
            'description' => "Crédits offerts à l'inscription",
        ]);

        event(new Registered($user));

        $token = $user->createToken('lettreai')->plainTextToken;

        return response()->json([
            'user' => new UserResource($user->load('role')),
            'token' => $token,
        ], 201);
    }

public function login(LoginRequest $request)
{
    $user = User::where('email', $request->email)->first();

    if (! $user || ! Hash::check($request->password, $user->password)) {
        throw ValidationException::withMessages([
            'email' => ['Identifiants incorrects.'],
        ]);
    }

    // Nouveau contrôle, ajouté avec le Module 2 : un compte suspendu
    // ne doit jamais pouvoir générer de nouveau token.
    if ($user->status === 'suspendu') {
        throw ValidationException::withMessages([
            'email' => ['Ce compte a été suspendu. Contactez le support.'],
        ]);
    }

    $token = $user->createToken('lettreai')->plainTextToken;

    return response()->json([
        'user' => new UserResource($user->load('role')),
        'token' => $token,
    ]);
}

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Déconnecté.']);
    }

    public function me(Request $request)
    {
        return new UserResource($request->user()->load('role'));
    }

    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => ['required', 'email']]);

        $status = Password::sendResetLink($request->only('email'));

        return $status === Password::RESET_LINK_SENT
            ? response()->json(['message' => 'Lien de réinitialisation envoyé.'])
            : response()->json(['message' => "Impossible d'envoyer le lien."], 422);
    }

    public function resetPassword(Request $request)
    {
        $request->validate([
            'token' => ['required'],
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => Hash::make($password)])->save();
            }
        );

        return $status === Password::PASSWORD_RESET
            ? response()->json(['message' => 'Mot de passe réinitialisé.'])
            : response()->json(['message' => 'Jeton invalide ou expiré.'], 422);
    }

    public function sendVerificationEmail(Request $request)
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Déjà vérifié.']);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['message' => 'E-mail de vérification envoyé.']);
    }

    

    public function verifyEmail(EmailVerificationRequest $request)
    {
        $request->fulfill();

        return response()->json(['message' => 'E-mail vérifié.']);
    }
}