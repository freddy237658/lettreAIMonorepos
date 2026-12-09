<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LetterResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,

            // On ré-expose le SLUG du modèle, pas son id numérique interne —
            // exactement le même principe que TemplateResource/CategoryResource
            // au Module 3, pour que React continue de raisonner en slugs.
            'templateId' => $this->template->slug,

            'title' => $this->title,
            'data' => $this->data,
            'tone' => $this->tone,
            'content' => $this->content,
            'style' => $this->style,
            'status' => $this->status,
            'createdAt' => $this->created_at->toIso8601String(),
            'updatedAt' => $this->updated_at->toIso8601String(),

            // mergeWhen : le tableau 'versions' n'apparaît dans le JSON QUE
            // si le contrôleur a chargé la relation à l'avance (->load('versions')).
            // Sur la liste "Mes lettres" (History.tsx) on n'en a pas besoin
            // (ça alourdirait la réponse pour rien) ; sur la vue détail
            // (LetterView.tsx), si.
            $this->mergeWhen($this->relationLoaded('versions'), [
                'versions' => LetterVersionResource::collection($this->versions),
            ]),
        ];
    }
}