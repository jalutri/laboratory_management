<?php

namespace Tests\Feature;

use App\Models\LaboratoryReport;
use App\Models\Sample;
use App\Models\TestResult;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class AuthAndRbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_health_endpoint_returns_ok(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    public function test_sanctum_login_me_and_logout_flow(): void
    {
        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => 'sarah.j@bmi.co.id',
            'password' => 'Password123!',
        ]);

        $loginResponse->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.role', 'analyst')
            ->assertJsonStructure(['data' => ['user', 'token']]);

        $token = $loginResponse->json('data.token');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'sarah.j@bmi.co.id');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/logout')
            ->assertOk();
    }

    public function test_rbac_business_rules_for_test_result_approvals(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        $supervisor = User::where('email', 'ahmad.h@bmi.co.id')->firstOrFail();
        $manager = User::where('email', 'dewi.s@bmi.co.id')->firstOrFail();
        $admin = User::where('email', 'budi.p@bmi.co.id')->firstOrFail();

        $submittedResult = TestResult::where('status', 'pending_supervisor_review')->firstOrFail();

        // Analyst cannot verify or approve their own results
        $this->assertFalse($analyst->can('verify', $submittedResult));
        $this->assertFalse($analyst->can('approve', $submittedResult));

        // Supervisor can verify or return submitted results, but cannot approve
        $this->assertTrue($supervisor->can('verify', $submittedResult));
        $this->assertTrue($supervisor->can('returnResult', $submittedResult));
        $this->assertFalse($supervisor->can('approve', $submittedResult));

        // System Administrator can manage users/roles/master data, but CANNOT approve test results
        $this->assertTrue(Gate::forUser($admin)->allows('manage-users'));
        $this->assertTrue(Gate::forUser($admin)->allows('manage-roles'));
        $this->assertTrue(Gate::forUser($admin)->allows('manage-master-data'));
        $this->assertFalse($admin->can('verify', $submittedResult));
        $this->assertFalse($admin->can('approve', $submittedResult));

        // Simulate supervisor verification -> status becomes 'pending_manager_approval'
        $submittedResult->update(['status' => 'pending_manager_approval']);

        // QA/QC Manager can approve, return, or request retest on verified results
        $this->assertTrue($manager->can('approve', $submittedResult));
        $this->assertTrue($manager->can('returnResult', $submittedResult));
        $this->assertTrue($manager->can('requestRetest', $submittedResult));
    }

    public function test_seeded_relational_data_integrity(): void
    {
        $this->assertDatabaseCount('roles', 5);
        $this->assertDatabaseCount('material_types', 4);
        $this->assertDatabaseCount('product_groups', 5);
        $this->assertDatabaseCount('qc_frequency_rules', 4);
        $this->assertDatabaseCount('qc_sampling_plans', 4);
        $this->assertDatabaseCount('samples', 2);
        $this->assertDatabaseCount('test_results', 2);
        $this->assertDatabaseCount('result_approvals', 2);
        $this->assertDatabaseCount('result_revisions', 1);
        $this->assertDatabaseCount('laboratory_reports', 1);

        $report = LaboratoryReport::with('reportSamples.testResult')->firstOrFail();
        $this->assertEquals('approved', $report->reportSamples->first()->testResult->status);

        $sample = Sample::with('testRequests.parameters')->firstOrFail();
        $this->assertGreaterThan(0, $sample->testRequests->count());
    }

    public function test_rbac_matrix_enforcement_across_all_roles(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        $supervisor = User::where('email', 'ahmad.h@bmi.co.id')->firstOrFail();
        $manager = User::where('email', 'dewi.s@bmi.co.id')->firstOrFail();
        $admin = User::where('email', 'budi.p@bmi.co.id')->firstOrFail();
        $viewer = User::whereHas('role', fn ($q) => $q->where('name', 'viewer'))->first();

        if (! $viewer) {
            $viewerRole = \App\Models\Role::where('name', 'viewer')->firstOrFail();
            $viewer = User::create([
                'name' => 'Viewer User',
                'email' => 'viewer@bmi.co.id',
                'role_id' => $viewerRole->id,
                'department' => 'QA',
                'is_active' => true,
                'password' => bcrypt('Password123!'),
            ]);
        }

        $this->assertTrue($admin->hasPermission('users.manage'));
        $this->assertTrue($admin->hasPermission('master_data.manage'));
        $this->assertFalse($admin->hasPermission('samples.create'));
        $this->assertFalse($admin->hasPermission('testing.view'));
        $this->assertFalse($admin->hasPermission('approvals.view'));
        $this->assertTrue($admin->hasPermission('equipment.delete'));
        $this->assertFalse($admin->hasPermission('reports.create'));
        $this->assertTrue($admin->hasPermission('audit.view'));

        $this->assertFalse($analyst->hasPermission('users.view'));
        $this->assertFalse($analyst->hasPermission('master_data.view'));
        $this->assertTrue($analyst->hasPermission('samples.delete'));
        $this->assertTrue($analyst->hasPermission('testing.create'));
        $this->assertFalse($analyst->hasPermission('approvals.view'));
        $this->assertTrue($analyst->hasPermission('equipment.view'));
        $this->assertFalse($analyst->hasPermission('equipment.manage'));
        $this->assertTrue($analyst->hasPermission('reports.view'));
        $this->assertFalse($analyst->hasPermission('reports.create'));
        $this->assertFalse($analyst->hasPermission('audit.view'));

        $this->assertFalse($supervisor->hasPermission('users.view'));
        $this->assertTrue($supervisor->hasPermission('master_data.view'));
        $this->assertFalse($supervisor->hasPermission('master_data.manage'));
        $this->assertTrue($supervisor->hasPermission('samples.view'));
        $this->assertFalse($supervisor->hasPermission('samples.create'));
        $this->assertTrue($supervisor->hasPermission('testing.view'));
        $this->assertFalse($supervisor->hasPermission('testing.create'));
        $this->assertTrue($supervisor->hasPermission('approvals.verify'));
        $this->assertFalse($supervisor->hasPermission('approvals.approve'));
        $this->assertTrue($supervisor->hasPermission('equipment.delete'));
        $this->assertTrue($supervisor->hasPermission('reports.view'));
        $this->assertFalse($supervisor->hasPermission('reports.create'));
        $this->assertTrue($supervisor->hasPermission('audit.view'));

        $this->assertFalse($manager->hasPermission('users.view'));
        $this->assertTrue($manager->hasPermission('master_data.view'));
        $this->assertFalse($manager->hasPermission('master_data.manage'));
        $this->assertTrue($manager->hasPermission('samples.view'));
        $this->assertFalse($manager->hasPermission('samples.create'));
        $this->assertTrue($manager->hasPermission('testing.view'));
        $this->assertFalse($manager->hasPermission('testing.create'));
        $this->assertTrue($manager->hasPermission('approvals.approve'));
        $this->assertTrue($manager->hasPermission('equipment.view'));
        $this->assertFalse($manager->hasPermission('equipment.manage'));
        $this->assertTrue($manager->hasPermission('reports.create'));
        $this->assertTrue($manager->hasPermission('audit.view'));

        $this->assertFalse($viewer->hasPermission('users.view'));
        $this->assertFalse($viewer->hasPermission('master_data.view'));
        $this->assertTrue($viewer->hasPermission('samples.view'));
        $this->assertFalse($viewer->hasPermission('samples.create'));
        $this->assertFalse($viewer->hasPermission('testing.view'));
        $this->assertFalse($viewer->hasPermission('approvals.view'));
        $this->assertTrue($viewer->hasPermission('equipment.view'));
        $this->assertFalse($viewer->hasPermission('equipment.manage'));
        $this->assertTrue($viewer->hasPermission('reports.view'));
        $this->assertFalse($viewer->hasPermission('reports.create'));
        $this->assertFalse($viewer->hasPermission('audit.view'));

        $this->actingAs($analyst)->getJson('/api/master-data')->assertOk();
        $this->actingAs($viewer)->getJson('/api/master-data')->assertForbidden();
        $this->actingAs($admin)->getJson('/api/test-results')->assertForbidden();
        $this->actingAs($viewer)->getJson('/api/test-results')->assertForbidden();
        $this->actingAs($supervisor)->getJson('/api/audit-logs')->assertOk();
        $this->actingAs($analyst)->getJson('/api/audit-logs')->assertForbidden();

        $viewerRole = \App\Models\Role::where('name', 'viewer')->firstOrFail();
        $this->actingAs($supervisor)
            ->putJson("/api/roles/{$viewerRole->id}/permissions", [
                'permissions' => ['samples.view'],
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->putJson("/api/roles/{$viewerRole->id}/permissions", [
                'permissions' => ['samples.view', 'equipment.view'],
            ])
            ->assertOk()
            ->assertJsonCount(2, 'data.permissions');
    }

    public function test_admin_can_send_targeted_and_broadcast_notifications(): void
    {
        $admin = User::where('email', 'budi.p@bmi.co.id')->firstOrFail();
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        $supervisor = User::where('email', 'ahmad.h@bmi.co.id')->firstOrFail();

        $this->actingAs($supervisor)
            ->postJson('/api/notifications/send', [
                'target_type' => 'all',
                'title' => 'Blocked',
                'message' => 'Should fail',
                'type' => 'info',
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->postJson('/api/notifications/send', [
                'target_type' => 'users',
                'user_ids' => [$analyst->id],
                'title' => 'Direct Alert',
                'message' => 'Please review sample #1',
                'type' => 'warning',
                'link' => '/samples',
            ])
            ->assertCreated()
            ->assertJsonPath('data.recipientCount', 1);

        $this->assertEquals(1, $analyst->notifications()->count());
        $this->assertEquals(0, $supervisor->notifications()->count());

        $this->actingAs($admin)
            ->postJson('/api/notifications/send', [
                'target_type' => 'roles',
                'roles' => ['analyst', 'supervisor'],
                'title' => 'Role Alert',
                'message' => 'Lab meeting at 14:00',
                'type' => 'info',
            ])
            ->assertCreated()
            ->assertJsonPath('data.recipientCount', 2);

        $this->assertEquals(2, $analyst->notifications()->count());
        $this->assertEquals(1, $supervisor->notifications()->count());

        $activeCount = User::where('is_active', true)->count();
        $this->actingAs($admin)
            ->postJson('/api/notifications/send', [
                'target_type' => 'all',
                'title' => 'System Broadcast',
                'message' => 'Maintenance tonight',
                'type' => 'error',
            ])
            ->assertCreated()
            ->assertJsonPath('data.recipientCount', $activeCount);
    }

    public function test_audit_logs_list_search_detail_and_export(): void
    {
        $admin = User::where('email', 'budi.p@bmi.co.id')->firstOrFail();
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();

        $this->actingAs($admin)
            ->postJson('/api/notifications/send', [
                'target_type' => 'users',
                'user_ids' => [$analyst->id],
                'title' => 'Audit Trigger',
                'message' => 'Testing audit log',
                'type' => 'info',
            ])
            ->assertCreated();

        $listRes = $this->actingAs($admin)
            ->getJson('/api/audit-logs?module=Notifications&search=Audit+Trigger&perPage=10')
            ->assertOk()
            ->assertJsonPath('success', true);

        $logId = $listRes->json('data.0.id');
        $this->assertNotNull($logId);
        $this->assertNotNull($listRes->json('data.0.userName'));
        $this->assertNotNull($listRes->json('data.0.createdAt'));

        $this->actingAs($admin)
            ->getJson("/api/audit-logs/{$logId}")
            ->assertOk()
            ->assertJsonPath('data.module', 'Notifications');

        $this->actingAs($admin)
            ->get('/api/audit-logs/export?module=Notifications')
            ->assertOk();

        $this->actingAs($analyst)
            ->getJson('/api/audit-logs/export')
            ->assertForbidden();
    }
}
