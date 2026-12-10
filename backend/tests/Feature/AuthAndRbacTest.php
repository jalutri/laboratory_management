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
        $this->assertDatabaseCount('roles', 4);
        $this->assertDatabaseCount('material_types', 3);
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
}
