<?php

namespace App\Http\Requests\Letter;

use Illuminate\Foundation\Http\FormRequest;

class StoreLetterRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Pas besoin de vérifier un propriétaire ici : la lettre n'existe
        // pas encore, donc il n'y a rien à protéger à ce stade (tout
        // utilisateur connecté peut créer SA PROPRE lettre).
        return true;
    }

    public function rules(): array
    {
        return [
            // On valide contre la colonne 'slug' de templates, PAS 'id' —
            // c'est ce que React envoie (voir le point d'architecture ci-dessus).
            'template_id' => ['required', 'string', 'exists:templates,slug'],
            'title' => ['required', 'string', 'max:150'],

            // 'data' est un objet libre (les valeurs du formulaire dynamique) :
            // on valide juste que c'est bien un tableau associatif, pas son contenu
            // précis, puisque chaque modèle a ses propres champs (voir Module 3).
            'data' => ['required', 'array'],
            'tone' => ['nullable', 'string', 'in:formel,professionnel,academique,cordial,administratif,simple'],
            'content' => ['required', 'string'],
            'style' => ['nullable', 'array'],
        ];
    }
}