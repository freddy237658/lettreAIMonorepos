<?php

namespace Tests\Unit;

use App\Services\Templates\DesignSanitizer;
use PHPUnit\Framework\TestCase;

class DesignSanitizerTest extends TestCase
{
    public function test_les_valeurs_dangereuses_sont_supprimees_ou_remplacees(): void
    {
        $clean = DesignSanitizer::sanitize([
            'primaryColor' => 'red; background:url(http://evil)',
            'page' => ['background' => 'javascript:alert(1)', 'margin' => ['top' => 9999, 'left' => -5]],
            'elements' => [
                ['type' => 'script', 'x' => 1],                                     // type inconnu → supprimé
                ['type' => 'rect', 'x' => 'abc', 'w' => 99999, 'fill' => 'url(x)'], // nombres et couleur invalides
                ['type' => 'image', 'src' => '../../.env'],                         // chemin non autorisé → supprimé
                ['type' => 'image', 'src' => 'template-assets/abcdefgh12345678.png'],
                ['type' => 'text', 'text' => '<script>alert(1)</script>', 'align' => 'justify; x:y'],
            ],
        ]);

        $this->assertSame('#4f46e5', $clean['primaryColor']);
        $this->assertSame('#ffffff', $clean['page']['background']);
        $this->assertSame(120.0, $clean['page']['margin']['top']);
        $this->assertSame(8.0, $clean['page']['margin']['left']);

        $this->assertCount(3, $clean['elements']);
        $this->assertSame('rect', $clean['elements'][0]['type']);
        $this->assertSame(0.0, $clean['elements'][0]['x']);
        $this->assertSame(210.0, $clean['elements'][0]['w']);
        $this->assertSame('#4f46e5', $clean['elements'][0]['fill']);
        $this->assertSame('image', $clean['elements'][1]['type']);
        $this->assertSame('left', $clean['elements'][2]['align']);
    }

    public function test_limites_du_nombre_d_elements_et_ids_uniques(): void
    {
        $many = array_fill(0, 200, ['type' => 'rect', 'id' => 'same']);
        $clean = DesignSanitizer::sanitize(['elements' => $many]);

        $this->assertCount(DesignSanitizer::MAX_ELEMENTS, $clean['elements']);
        $this->assertCount(DesignSanitizer::MAX_ELEMENTS, array_unique(array_column($clean['elements'], 'id')));
    }

    public function test_un_ancien_design_sans_elements_reste_valide(): void
    {
        $legacy = ['primaryColor' => '#123', 'fontFamily' => 'serif', 'headerStyle' => 'band'];
        $clean = DesignSanitizer::sanitize($legacy);

        $this->assertSame('#112233', $clean['primaryColor']);
        $this->assertSame('serif', $clean['fontFamily']);
        $this->assertSame('band', $clean['headerStyle']);
        $this->assertFalse(DesignSanitizer::hasCanvas($clean));
    }
}
