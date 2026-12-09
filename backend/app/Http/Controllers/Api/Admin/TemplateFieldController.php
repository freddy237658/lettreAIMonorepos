<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\TemplateFieldRequest;
use App\Http\Resources\TemplateFieldResource;
use App\Models\Template;
use App\Models\TemplateField;

class TemplateFieldController extends Controller
{
    /**
     * Les 3 méthodes reçoivent $template directement depuis l'URL
     * (ex. /admin/templates/{template}/fields) grâce au route-model binding —
     * chaque champ est toujours créé/modifié DANS le contexte d'un modèle précis.
     */
    public function store(TemplateFieldRequest $request, Template $template)
    {
        $field = $template->fields()->create($request->validated());

        return new TemplateFieldResource($field);
    }

    public function update(TemplateFieldRequest $request, Template $template, TemplateField $field)
    {
        // Vérification de cohérence : empêche de modifier le champ n°5 d'un
        // AUTRE modèle en passant simplement un autre id dans l'URL par erreur.
        abort_if($field->template_id !== $template->id, 404);

        $field->update($request->validated());

        return new TemplateFieldResource($field);
    }

    public function destroy(Template $template, TemplateField $field)
    {
        abort_if($field->template_id !== $template->id, 404);

        $field->delete();

        return response()->json(['message' => 'Champ supprimé.']);
    }
}