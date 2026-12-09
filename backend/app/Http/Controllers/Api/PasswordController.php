<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * PUT /api/user/password — changement de mot de passe depuis « Mon compte › Sécurité ».
 * On exige l'ancien mot de passe : un jeton volé ne suffit pas à prendre le contrôle du compte.
 */
class PasswordController extends Controller
{
    public function update(Request $request)
    {
        $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $user = $request->user();

        if (! Hash::check($request->current_password, $user->password)) {
            throw ValidationException::withMessages(['current_password' => ['Mot de passe actuel incorrect.']]);
        }

        $user->forceFill(['password' => Hash::make($request->password)])->save();

        // On révoque les AUTRES appareils connectés, mais on garde la session en cours.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Mot de passe mis à jour.']);
    }
}
