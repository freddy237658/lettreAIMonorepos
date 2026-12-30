<?php

namespace Tests\Unit;

use App\Services\AI\PromptBuilder;
use PHPUnit\Framework\TestCase;

class PromptLanguageTest extends TestCase
{
    public function test_le_prompt_systeme_suit_la_langue_demandee(): void
    {
        $builder = new PromptBuilder();

        $this->assertStringContainsString('en français', $builder->system());
        $this->assertStringContainsString('en français', $builder->system('fr'));
        $this->assertStringContainsString('correct, natural English', $builder->system('en'));
        // La règle anti-injection doit rester présente dans les deux langues.
        $this->assertStringContainsString('<donnees>', $builder->system('en'));
    }
}
