<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AI\GenerateLetterRequest;
use App\Http\Requests\AI\TransformTextRequest;
use App\Models\Template;
use App\Models\User;
use App\Services\AI\AIManager;
use App\Services\AI\AIResult;
use App\Services\AI\PromptBuilder;
use App\Services\CreditService;
use Illuminate\Validation\ValidationException;

/**
 * Contrôleur "fin" : il valide, délègue au service, formate la réponse.
 * Toute la mécanique vit dans AIManager, pas ici.
 */
class AIController extends Controller
{
    public function __construct(
        private readonly AIManager $ai,
        private readonly PromptBuilder $prompts,
        private readonly CreditService $credits,
    ) {}

    /** POST /api/ai/generate */
    public function generate(GenerateLetterRequest $request)
    {
        $user = $request->user();

        $template = Template::where('slug', $request->input('template_id'))
            ->published()
            ->with('fields')
            ->firstOrFail();

        // Vérification CÔTÉ SERVEUR : le cadenas affiché par React n'est qu'un confort.
        if ($template->is_premium && ! $user->hasPremiumAccess()) {
            return response()->json([
                'message' => 'Ce modèle est réservé aux abonnés Premium.',
                'code' => 'premium_required',
            ], 403);
        }

        $data = $request->input('data', []);
        $this->assertRequiredFields($template, $data);

        // Arguments nommés (PHP 8) : on lit directement à quoi sert chaque valeur.
        $result = $this->ai->run(
            user: $user,
            task: 'generate',
            system: $this->prompts->system($request->input('language', 'fr')),
            prompt: $this->prompts->generate($template, $data, $request->input('tone', 'professionnel')),
            options: $this->prompts->options('generate'),
            letterId: $request->integer('letter_id') ?: null,
        );

        return $this->respond($user, $result);
    }

    // Les 4 actions de transformation partagent la même logique (voir transform()).
    public function rewrite(TransformTextRequest $request) { return $this->transform($request, 'rewrite'); }
    public function correct(TransformTextRequest $request) { return $this->transform($request, 'correct'); }
    public function shorten(TransformTextRequest $request) { return $this->transform($request, 'shorten'); }
    public function expand(TransformTextRequest $request) { return $this->transform($request, 'expand'); }

    private function transform(TransformTextRequest $request, string $task)
    {
        $user = $request->user();

        $result = $this->ai->run(
            user: $user,
            task: $task,
            system: $this->prompts->system($request->input('language', 'fr')),
            prompt: $this->prompts->transform($task, $request->input('text'), $request->input('tone')),
            options: $this->prompts->options($task),
            letterId: $request->integer('letter_id') ?: null,
        );

        return $this->respond($user, $result);
    }

    /**
     * Ne JAMAIS faire confiance à la validation du frontend : on revérifie ici que
     * les champs marqués "requis" dans template_fields (Module 3) sont bien remplis.
     */
    private function assertRequiredFields(Template $template, array $data): void
    {
        $errors = [];

        foreach ($template->fields as $field) {
            if ($field->required && blank($data[$field->name] ?? null)) {
                $errors["data.{$field->name}"] = ["Le champ « {$field->label} » est requis."];
            }
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors); // => réponse 422
        }
    }

    private function respond(User $user, AIResult $result)
    {
        return response()->json([
            'content' => $result->content,
            'creditsUsed' => $result->creditsUsed,
            'creditsBalance' => $this->credits->balanceFor($user), // null = illimité
            'meta' => [
                'provider' => $result->provider,
                'latencyMs' => $result->latencyMs,
            ],
        ]);
    }
}