<?php

namespace Tests\Unit;

use App\Services\AI\Providers\OpenAICompatibleProvider;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GroqProviderTest extends TestCase
{
    public function test_groq_utilise_gpt_oss_avec_reasoning_effort_et_marge(): void
    {
        config(['ai.providers.groq.api_key' => 'gsk_test']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => 'Bonjour']]]])]);

        $provider = new OpenAICompatibleProvider('groq', config('ai.providers.groq'));
        $this->assertTrue($provider->isConfigured());
        $this->assertSame('Bonjour', $provider->generate('Dis bonjour', ['max_tokens' => 1500]));

        Http::assertSent(function (Request $r) {
            return str_ends_with($r->url(), '/openai/v1/chat/completions')
                && $r['model'] === 'openai/gpt-oss-120b'
                && $r['reasoning_effort'] === 'low'
                && $r['max_tokens'] === 2500
                && $r->hasHeader('Authorization', 'Bearer gsk_test');
        });
    }

    public function test_les_autres_fournisseurs_ne_recoivent_pas_de_reglage_de_raisonnement(): void
    {
        config(['ai.providers.mistral.api_key' => 'k']);
        Http::fake(['api.mistral.ai/*' => Http::response(['choices' => [['message' => ['content' => 'ok']]]])]);

        (new OpenAICompatibleProvider('mistral', config('ai.providers.mistral')))->generate('x');

        Http::assertSent(fn (Request $r) => ! isset($r['reasoning_effort']) && $r['max_tokens'] === 1500);
    }
}
