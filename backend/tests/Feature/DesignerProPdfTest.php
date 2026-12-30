<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Letter;
use App\Models\LetterType;
use App\Models\Role;
use App\Models\Template;
use App\Models\User;
use App\Services\Pdf\LetterPdfService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** Rendu réel (DomPDF) des nouveaux outils : polices du catalogue, formes/icônes SVG, photo, signature. */
class DesignerProPdfTest extends TestCase
{
    use RefreshDatabase;

    private function png(int $w, int $h, array $rgb): string
    {
        $im = imagecreatetruecolor($w, $h);
        imagefill($im, 0, 0, imagecolorallocate($im, ...$rgb));
        ob_start();
        imagepng($im);

        return (string) ob_get_clean();
    }

    public function test_pdf_avec_polices_formes_icones_photo_et_signature(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        Storage::disk('public')->put('photos/me.png', $this->png(300, 200, [200, 80, 90]));
        Storage::disk('public')->put('signatures/me.png', $this->png(400, 100, [20, 20, 120]));

        $role = Role::firstOrCreate(['name' => 'utilisateur'], ['description' => 'u']);
        $user = User::factory()->create(['role_id' => $role->id, 'photo_path' => 'photos/me.png', 'signature_path' => 'signatures/me.png']);

        $cat = Category::create(['name' => 'Emploi', 'slug' => 'emploi']);
        $type = LetterType::create(['category_id' => $cat->id, 'name' => 'g', 'slug' => 'emploi-general', 'position' => 0]);
        $design = [
            'bodyFont' => 'lora',
            'page' => ['background' => '#fffaf0', 'margin' => ['top' => 60, 'right' => 20, 'bottom' => 20, 'left' => 20]],
            'elements' => [
                ['id' => 'w', 'type' => 'shape', 'glyph' => 'wave-top', 'x' => 0, 'y' => 0, 'w' => 210, 'h' => 45, 'fill' => '#7c3aed'],
                ['id' => 'r', 'type' => 'shape', 'glyph' => 'ring', 'x' => 170, 'y' => 60, 'w' => 25, 'h' => 25, 'fill' => '#f59e0b', 'flipX' => true],
                ['id' => 'p', 'type' => 'photo', 'x' => 20, 'y' => 8, 'w' => 36, 'h' => 36, 'mask' => 'circle', 'stroke' => '#ffffff', 'strokeWidth' => 1.2],
                ['id' => 't', 'type' => 'text', 'x' => 62, 'y' => 14, 'w' => 120, 'h' => 14, 'text' => '{{nom}}', 'fontSize' => 26, 'bold' => true, 'color' => '#ffffff', 'fontFamily' => 'playfair'],
                ['id' => 'u', 'type' => 'text', 'x' => 62, 'y' => 28, 'w' => 120, 'h' => 8, 'text' => 'Développeuse web', 'fontSize' => 14, 'color' => '#ede9fe', 'fontFamily' => 'greatvibes', 'underline' => true],
                ['id' => 'i', 'type' => 'icon', 'glyph' => 'i-telephone-fill', 'x' => 20, 'y' => 285, 'w' => 5, 'h' => 5, 'fill' => '#7c3aed'],
                ['id' => 'h', 'type' => 'shape', 'glyph' => 'star', 'x' => 100, 'y' => 100, 'w' => 30, 'h' => 30, 'fill' => '#ff0000', 'hidden' => true],
                ['id' => 's', 'type' => 'signature', 'x' => 130, 'y' => 250, 'w' => 60, 'h' => 20],
            ],
        ];
        $tpl = Template::create(['letter_type_id' => $type->id, 'name' => 'Pro', 'slug' => 'pro-1', 'status' => 'published', 'design' => $design]);
        $letter = Letter::create([
            'user_id' => $user->id, 'template_id' => $tpl->id, 'title' => 'Lettre',
            'data' => ['nom' => 'Éléonore Mbarga', 'ville' => 'Douala'], 'tone' => 'professionnel', 'status' => 'genere',
            'content' => "Madame, Monsieur,\n\nJe vous écris pour postuler à votre offre.\n\nCordialement", 'style' => ['fontSize' => 15],
        ]);

        $pdf = Storage::disk('local')->get(app(LetterPdfService::class)->pathFor($letter));
        $this->assertStringStartsWith('%PDF', $pdf);
        foreach (['Lora', 'PlayfairDisplay', 'GreatVibes'] as $font) {
            $this->assertStringContainsString($font, $pdf, "police $font absente du PDF");
        }
        file_put_contents(sys_get_temp_dir().'/designer-pro.pdf', $pdf);
    }
}
