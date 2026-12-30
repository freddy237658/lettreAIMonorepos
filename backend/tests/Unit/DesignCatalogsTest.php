<?php

namespace Tests\Unit;

use App\Services\Templates\DesignSanitizer;
use App\Services\Templates\FontCatalog;
use App\Services\Templates\GlyphCatalog;
use Tests\TestCase;

class DesignCatalogsTest extends TestCase
{
    public function test_chaque_police_du_catalogue_a_ses_fichiers_ttf(): void
    {
        foreach (FontCatalog::all() as $key => $def) {
            $this->assertContains('regular', $def['variants'], "$key sans variante regular");
            foreach ($def['variants'] as $variant) {
                $this->assertFileExists(resource_path("fonts/{$key}-{$variant}.ttf"));
            }
        }
    }

    public function test_les_catalogues_du_frontend_sont_identiques_a_ceux_du_backend(): void
    {
        $front = base_path('../frontend/src/data');
        if (! is_dir($front)) {
            $this->markTestSkipped('Dossier frontend absent (backend seul).');
        }

        $this->assertSame(
            file_get_contents(resource_path('design/glyphs.json')),
            file_get_contents($front.'/glyphs.json'),
            'glyphs.json a divergé : relancez tools/build-design-glyphs.py'
        );

        preg_match_all("/key: '([a-z]+)', label: '([^']+)'/", (string) file_get_contents($front.'/fonts.ts'), $m, PREG_SET_ORDER);
        $frontFonts = array_column($m, 2, 1);
        $backFonts = array_map(fn ($d) => $d['label'], FontCatalog::all());
        $this->assertSame($backFonts, $frontFonts, 'fonts.ts a divergé du manifest.json');
    }

    public function test_les_glyphes_ont_un_trace_et_un_type_valides(): void
    {
        $this->assertGreaterThan(60, count(GlyphCatalog::all()));
        foreach (GlyphCatalog::all() as $id => $g) {
            $this->assertContains($g['kind'], ['shape', 'icon'], $id);
            $this->assertMatchesRegularExpression('/^[MmLlHhVvCcSsQqTtAaZz0-9\s.,\-]+$/', $g['d'], "tracé suspect pour $id");
            $this->assertStringStartsWith('data:image/svg+xml;base64,', GlyphCatalog::svgDataUri($id, '#112233'));
        }
    }

    public function test_le_sanitizer_accepte_les_nouveaux_elements_et_refuse_les_valeurs_dangereuses(): void
    {
        $out = DesignSanitizer::sanitize([
            'bodyFont' => 'lora',
            'elements' => [
                ['type' => 'shape', 'glyph' => 'star', 'fill' => '#ff0000', 'flipX' => true],
                ['type' => 'shape', 'glyph' => 'i-telephone-fill', 'fill' => '#ff0000'],            // icône utilisée comme forme : refusée
                ['type' => 'icon', 'glyph' => '"><script>', 'fill' => '#ff0000'],                   // glyphe inconnu : refusé
                ['type' => 'icon', 'glyph' => 'i-envelope-fill', 'fill' => 'red;background:url(x)'], // couleur invalide : défaut
                ['type' => 'photo', 'mask' => 'hexagon', 'stroke' => '#ffffff', 'strokeWidth' => 99],
                ['type' => 'signature', 'hidden' => true, 'locked' => true],
                ['type' => 'text', 'text' => 'a', 'fontFamily' => 'lora', 'underline' => true],
                ['type' => 'text', 'text' => 'b', 'fontFamily' => "x'; } body { display:none"],
            ],
        ]);

        $this->assertSame('lora', $out['bodyFont']);
        $e = $out['elements'];
        $this->assertCount(6, $e); // les deux glyphes invalides ont disparu
        $this->assertSame('star', $e[0]['glyph']);
        $this->assertTrue($e[0]['flipX']);
        $this->assertSame('#4f46e5', $e[1]['fill']);
        $this->assertSame('circle', $e[2]['mask']);
        $this->assertSame(10.0, $e[2]['strokeWidth']);
        $this->assertTrue($e[3]['hidden']);
        $this->assertTrue($e[3]['locked']);
        $this->assertSame('lora', $e[4]['fontFamily']);
        $this->assertTrue($e[4]['underline']);
        $this->assertSame('inherit', $e[5]['fontFamily']);
        $this->assertArrayNotHasKey('bodyFont', DesignSanitizer::sanitize(['bodyFont' => '../../etc/passwd']));
    }

    public function test_les_grandes_marges_des_colonnes_laterales_sont_conservees_mais_pas_les_aberrantes(): void
    {
        $ok = DesignSanitizer::sanitize(['page' => ['margin' => ['top' => 78, 'right' => 20, 'bottom' => 24, 'left' => 76]]]);
        $this->assertSame(76.0, $ok['page']['margin']['left']);
        $this->assertSame(78.0, $ok['page']['margin']['top']);

        // 105 + 105 mm de marges = plus de zone de texte : retour aux marges standard
        $bad = DesignSanitizer::sanitize(['page' => ['margin' => ['top' => 22, 'right' => 105, 'bottom' => 22, 'left' => 105]]]);
        $this->assertSame(22.0, $bad['page']['margin']['left']);
        $this->assertSame(22.0, $bad['page']['margin']['right']);
    }
}
