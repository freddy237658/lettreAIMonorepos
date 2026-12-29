<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Letter;
use App\Models\Role;
use App\Models\Template;
use App\Models\User;
use App\Services\Pdf\LetterPdfService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TemplateDesignerTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role = 'utilisateur'): User
    {
        $r = Role::firstOrCreate(['name' => $role], ['description' => $role]);

        return User::factory()->create(['role_id' => $r->id]);
    }

    private function design(): array
    {
        return [
            'fontFamily' => 'sans',
            'page' => ['background' => '#fdfdfd', 'margin' => ['top' => 55, 'right' => 20, 'bottom' => 20, 'left' => 20]],
            'elements' => [
                ['id' => 'a', 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 210, 'h' => 40, 'fill' => '#4f46e5', 'repeat' => 'first'],
                ['id' => 'b', 'type' => 'text', 'x' => 20, 'y' => 12, 'w' => 120, 'h' => 12, 'text' => '{{nom}}', 'fontSize' => 22, 'bold' => true, 'color' => '#ffffff'],
                ['id' => 'c', 'type' => 'ellipse', 'x' => 170, 'y' => 8, 'w' => 24, 'h' => 24, 'fill' => '#f59e0b', 'stroke' => '#ffffff', 'strokeWidth' => 1.5],
                ['id' => 'd', 'type' => 'rect', 'x' => 0, 'y' => 287, 'w' => 210, 'h' => 10, 'fill' => '#7c3aed', 'repeat' => 'all'],
            ],
        ];
    }

    public function test_cycle_complet_brouillon_publication_catalogue(): void
    {
        $admin = $this->user('admin');
        Category::create(['name' => 'Emploi', 'slug' => 'emploi', 'default_premium' => true]);
        Sanctum::actingAs($admin);

        // 1. Création : brouillon, et premium hérité de la catégorie
        $created = $this->postJson('/api/admin/templates', ['category' => 'emploi', 'name' => 'Mon modèle'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.isPremium', true);
        $slug = $created->json('data.id');

        // 2. Invisible pour le public, visible pour l'admin
        $this->getJson('/api/templates')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/templates/{$slug}")->assertNotFound();
        $this->getJson('/api/admin/templates?status=draft')->assertOk()->assertJsonCount(1, 'data');

        // 3. Le design est enregistré ET nettoyé
        $res = $this->putJson("/api/admin/templates/{$slug}/design", ['design' => $this->design() + ['primaryColor' => 'red;evil']])
            ->assertOk();
        $this->assertSame('#4f46e5', $res->json('data.design.primaryColor'));
        $this->assertCount(4, $res->json('data.design.elements'));

        // 4. Publication refusée tant qu'il n'y a aucun champ
        $this->postJson("/api/admin/templates/{$slug}/publish")->assertStatus(422);
        $this->postJson("/api/admin/templates/{$slug}/fields", ['name' => 'nom', 'label' => 'Nom', 'type' => 'text', 'required' => true])
            ->assertCreated();

        // 5. Publication → visible
        $this->postJson("/api/admin/templates/{$slug}/publish")->assertOk()->assertJsonPath('data.status', 'published');
        $this->getJson('/api/templates')->assertJsonCount(1, 'data');
        $this->getJson("/api/templates/{$slug}")->assertOk()->assertJsonPath('data.design.elements.0.type', 'rect');

        // 6. Dépublication → disparaît
        $this->postJson("/api/admin/templates/{$slug}/unpublish")->assertOk();
        $this->getJson('/api/templates')->assertJsonCount(0, 'data');

        // 7. Duplication → copie en brouillon avec ses champs et son design
        $copy = $this->postJson("/api/admin/templates/{$slug}/duplicate")->assertCreated();
        $this->assertSame('draft', $copy->json('data.status'));
        $this->assertCount(1, $copy->json('data.fields'));
        $this->assertCount(4, $copy->json('data.design.elements'));
    }

    public function test_un_utilisateur_ordinaire_ne_peut_pas_utiliser_l_admin(): void
    {
        Sanctum::actingAs($this->user());
        $this->getJson('/api/admin/templates')->assertForbidden();
        $this->postJson('/api/admin/design-assets')->assertForbidden();
    }

    public function test_un_modele_premium_est_refuse_a_un_utilisateur_gratuit(): void
    {
        $cat = Category::create(['name' => 'Emploi', 'slug' => 'emploi']);
        $type = \App\Models\LetterType::create(['category_id' => $cat->id, 'name' => 'g', 'slug' => 'emploi-general', 'position' => 0]);
        $tpl = Template::create([
            'letter_type_id' => $type->id, 'name' => 'P', 'slug' => 'p-1', 'is_premium' => true,
            'status' => 'published', 'design' => $this->design(),
        ]);

        Sanctum::actingAs($this->user());
        $this->postJson('/api/letters', ['template_id' => $tpl->slug, 'title' => 'T', 'data' => ['nom' => 'X'], 'content' => 'Bonjour'])
            ->assertForbidden()->assertJsonPath('code', 'premium_required');
    }

    public function test_televersement_d_image_et_refus_des_fichiers_dangereux(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->user('admin'));

        $ok = $this->post('/api/admin/design-assets', ['image' => UploadedFile::fake()->image('logo.png', 100, 100)], ['Accept' => 'application/json']);
        $ok->assertCreated();
        $this->assertMatchesRegularExpression('#^template-assets/[A-Za-z0-9]{24}\.png$#', $ok->json('src'));
        Storage::disk('public')->assertExists($ok->json('src'));

        $this->post('/api/admin/design-assets', ['image' => UploadedFile::fake()->create('x.svg', 3, 'image/svg+xml')], ['Accept' => 'application/json'])
            ->assertStatus(422);
        $this->post('/api/admin/design-assets', ['image' => UploadedFile::fake()->create('x.php', 3, 'application/x-php')], ['Accept' => 'application/json'])
            ->assertStatus(422);
    }

    public function test_le_pdf_canvas_est_genere(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $cat = Category::create(['name' => 'Emploi', 'slug' => 'emploi']);
        $type = \App\Models\LetterType::create(['category_id' => $cat->id, 'name' => 'g', 'slug' => 'emploi-general', 'position' => 0]);
        $design = $this->design();
        Storage::disk('public')->put('template-assets/abcdefgh12345678.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
        ));
        $design['elements'][] = ['id' => 'img', 'type' => 'image', 'x' => 150, 'y' => 5, 'w' => 20, 'h' => 20, 'src' => 'template-assets/abcdefgh12345678.png'];

        $tpl = Template::create([
            'letter_type_id' => $type->id, 'name' => 'C', 'slug' => 'c-1', 'status' => 'published', 'design' => $design,
        ]);
        $user = $this->user();
        $letter = Letter::create([
            'user_id' => $user->id, 'template_id' => $tpl->id, 'title' => 'Ma lettre',
            'data' => ['nom' => 'Jean Dupont', 'ville' => 'Douala', 'objet' => 'Candidature'],
            'tone' => 'professionnel', 'status' => 'genere',
            'content' => str_repeat("Madame, Monsieur,\n\nJe vous écris pour postuler à votre offre d'emploi.\n\n", 25),
            'style' => ['fontSize' => 15],
        ]);

        $path = app(LetterPdfService::class)->pathFor($letter);
        $pdf = Storage::disk('local')->get($path);

        $this->assertStringStartsWith('%PDF', $pdf);
        file_put_contents(sys_get_temp_dir().'/canvas-test.pdf', $pdf); // pour inspection visuelle
    }
}
