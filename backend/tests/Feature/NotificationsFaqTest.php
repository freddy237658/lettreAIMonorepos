<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\Faq;
use App\Models\Role;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationsFaqTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role = 'utilisateur', array $attrs = []): User
    {
        $r = Role::firstOrCreate(['name' => $role], ['description' => $role]);

        return User::factory()->create(['role_id' => $r->id] + $attrs);
    }

    public function test_chacun_ne_voit_et_ne_modifie_que_ses_notifications(): void
    {
        $a = $this->user();
        $b = $this->user();
        $svc = app(NotificationService::class);
        $svc->notify($a, 'info', 'Pour A 1', 'x');
        $svc->notify($a, 'success', 'Pour A 2', 'y', '/app/mes-lettres');
        $nb = $svc->notify($b, 'info', 'Pour B', 'z');

        Sanctum::actingAs($a);
        $this->getJson('/api/notifications')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('unreadCount', 2)
            ->assertJsonPath('data.0.title', 'Pour A 2')->assertJsonPath('data.0.link', '/app/mes-lettres');
        $this->getJson('/api/notifications/unread-count')->assertJsonPath('count', 2);

        // la notification de B est introuvable pour A (404, pas 403 : on ne révèle pas qu'elle existe)
        $this->postJson("/api/notifications/{$nb->id}/read")->assertNotFound();
        $this->deleteJson("/api/notifications/{$nb->id}")->assertNotFound();
        $this->assertFalse($nb->fresh()->read);

        $first = AppNotification::where('user_id', $a->id)->first();
        $this->postJson("/api/notifications/{$first->id}/read")->assertOk()->assertJsonPath('data.read', true);
        $this->getJson('/api/notifications?unread=1')->assertJsonCount(1, 'data');

        $this->postJson('/api/notifications/read-all')->assertOk();
        $this->getJson('/api/notifications/unread-count')->assertJsonPath('count', 0);
        $this->assertFalse($nb->fresh()->read, 'read-all ne touche que mes notifications');

        $this->deleteJson("/api/notifications/{$first->id}")->assertNoContent();
        $this->assertDatabaseMissing('app_notifications', ['id' => $first->id]);
    }

    public function test_les_liens_externes_sont_refuses(): void
    {
        $u = $this->user();
        $svc = app(NotificationService::class);
        $this->assertNull($svc->notify($u, 'info', 't', 'x', 'https://evil.test')->link);
        $this->assertNull($svc->notify($u, 'info', 't', 'x', '//evil.test')->link);
        $this->assertNull($svc->notify($u, 'info', 't', 'x', 'javascript:alert(1)')->link);
        $this->assertSame('/modeles/abc', $svc->notify($u, 'info', 't', 'x', '/modeles/abc')->link);
    }

    public function test_diffusion_admin_par_public_et_historique(): void
    {
        $admin = $this->user('admin');
        $free = $this->user();
        $this->user('utilisateur', ['status' => 'suspendu']);
        Sanctum::actingAs($this->user()); // simple utilisateur : interdit
        $this->postJson('/api/admin/notifications/broadcast', ['title' => 't', 'text' => 'x', 'type' => 'info', 'audience' => 'all'])->assertForbidden();

        Sanctum::actingAs($admin);
        $this->postJson('/api/admin/notifications/broadcast', ['title' => 'Maintenance', 'text' => 'Ce soir 22h', 'type' => 'security', 'audience' => 'all'])
            ->assertCreated()->assertJsonPath('data.recipients', 3); // admin + 2 utilisateurs actifs ; le suspendu est exclu
        $this->postJson('/api/admin/notifications/broadcast', ['title' => 'x', 'text' => 'x', 'type' => 'bidon', 'audience' => 'all'])->assertUnprocessable();

        AppNotification::where('user_id', $free->id)->update(['read' => true]);
        $row = $this->getJson('/api/admin/notifications/broadcasts')->assertOk()->json('data.0');
        $this->assertSame('Maintenance', $row['title']);
        $this->assertSame(3, $row['recipients']);
        $this->assertSame(1, $row['reads']);
    }

    public function test_faq_publique_admin_crud_et_ordre(): void
    {
        $this->assertGreaterThanOrEqual(8, Faq::count(), 'la FAQ de départ est insérée par la migration');
        $public = $this->getJson('/api/faqs')->assertOk()->json('data');
        $this->assertNotEmpty($public);
        $this->assertArrayNotHasKey('is_published', $public[0]);

        Sanctum::actingAs($this->user());
        $this->postJson('/api/admin/faqs', ['question' => 'q', 'answer' => 'a'])->assertForbidden();

        Sanctum::actingAs($this->user('admin'));
        $id = $this->postJson('/api/admin/faqs', ['question' => 'Nouvelle ?', 'answer' => 'Oui.', 'category' => ' '])->assertCreated()
            ->assertJsonPath('data.category', 'Général')->json('data.id');
        $this->postJson('/api/admin/faqs', ['question' => '', 'answer' => 'a'])->assertUnprocessable();

        $this->putJson("/api/admin/faqs/$id", ['question' => 'Brouillon ?', 'answer' => 'Peut-être.', 'is_published' => false])->assertOk();
        $this->assertNotContains($id, array_column($this->getJson('/api/faqs')->json('data'), 'id'), 'une question non publiée est invisible');
        $this->assertContains($id, array_column($this->getJson('/api/admin/faqs')->json('data'), 'id'));

        $ids = array_reverse(array_column($this->getJson('/api/admin/faqs')->json('data'), 'id'));
        $this->putJson('/api/admin/faqs/reorder', ['ids' => $ids])->assertOk();
        $this->assertSame($ids, array_column($this->getJson('/api/admin/faqs')->json('data'), 'id'));

        $this->deleteJson("/api/admin/faqs/$id")->assertNoContent();
        $this->assertDatabaseMissing('faqs', ['id' => $id]);
    }

    public function test_inscription_cree_une_notification_de_bienvenue(): void
    {
        Role::firstOrCreate(['name' => 'utilisateur'], ['description' => 'u']);
        $this->postJson('/api/auth/register', ['first_name' => 'Awa', 'last_name' => 'N', 'email' => 'awa@test.cm', 'password' => 'Secret123!', 'password_confirmation' => 'Secret123!'])->assertSuccessful();
        $u = User::where('email', 'awa@test.cm')->first();
        $this->assertSame(1, AppNotification::where('user_id', $u->id)->count());
    }
}
