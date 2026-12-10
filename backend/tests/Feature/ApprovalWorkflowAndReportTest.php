<?php

namespace Tests\Feature;

use App\Models\Equipment;
use App\Models\TestRequestParameter;
use App\Models\TestResult;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApprovalWorkflowAndReportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_full_approval_workflow_and_unauthorized_role_protection(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        $supervisor = User::where('email', 'ahmad.h@bmi.co.id')->firstOrFail();
        $manager = User::where('email', 'dewi.s@bmi.co.id')->firstOrFail();
        $admin = User::where('email', 'budi.p@bmi.co.id')->firstOrFail();

        $result = TestResult::where('status', 'pending_supervisor_review')->firstOrFail();

        // Analyst cannot verify or approve
        Sanctum::actingAs($analyst);
        $this->postJson("/api/test-results/{$result->id}/verify")->assertForbidden();
        $this->postJson("/api/test-results/{$result->id}/approve")->assertForbidden();

        // System Admin cannot verify or approve
        Sanctum::actingAs($admin);
        $this->postJson("/api/test-results/{$result->id}/verify")->assertForbidden();
        $this->postJson("/api/test-results/{$result->id}/approve")->assertForbidden();

        // Supervisor verifies -> pending_manager_approval
        Sanctum::actingAs($supervisor);
        $this->postJson("/api/test-results/{$result->id}/verify", [
            'comment' => 'Incubator log verified.',
        ])->assertOk()->assertJsonPath('data.status', 'pending_manager_approval');

        // Supervisor cannot give final approval
        $this->postJson("/api/test-results/{$result->id}/approve")->assertForbidden();

        // QA/QC Manager approves -> approved
        Sanctum::actingAs($manager);
        $this->postJson("/api/test-results/{$result->id}/approve", [
            'comment' => 'Final QA/QC approval.',
        ])->assertOk()->assertJsonPath('data.status', 'approved');

        $this->assertDatabaseHas('audit_logs', [
            'module' => 'Approvals',
            'action' => 'approve_result',
            'auditable_id' => $result->id,
        ]);
    }

    public function test_return_and_retest_preserves_historical_results(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        $supervisor = User::where('email', 'ahmad.h@bmi.co.id')->firstOrFail();
        $manager = User::where('email', 'dewi.s@bmi.co.id')->firstOrFail();

        $result = TestResult::where('status', 'pending_supervisor_review')->firstOrFail();

        // Supervisor returns with comment
        Sanctum::actingAs($supervisor);
        $this->postJson("/api/test-results/{$result->id}/return", [
            'comment' => 'Please recheck dilution factor.',
        ])->assertOk()->assertJsonPath('data.status', 'returned_by_supervisor');

        // Analyst resubmits
        Sanctum::actingAs($analyst);
        $this->postJson("/api/test-results/{$result->id}/submit")->assertOk();

        // Supervisor verifies
        Sanctum::actingAs($supervisor);
        $this->postJson("/api/test-results/{$result->id}/verify")->assertOk();

        // Manager requests retest
        Sanctum::actingAs($manager);
        $this->postJson("/api/test-results/{$result->id}/request-retest", [
            'comment' => 'Duplicate plate needed.',
        ])->assertOk()->assertJsonPath('data.status', 'retest_required');

        // Analyst records retest attempt while preserving original result
        Sanctum::actingAs($analyst);
        $retestRes = $this->postJson('/api/test-results', [
            'test_request_parameter_id' => $result->test_request_parameter_id,
            'equipment_id' => $result->equipment_id,
            'parent_result_id' => $result->id,
            'numeric_value' => 118000,
            'submit' => true,
        ]);

        $retestRes->assertCreated()
            ->assertJsonPath('data.isRetest', true)
            ->assertJsonPath('data.attemptNumber', 2);
    }

    public function test_report_generation_requires_approved_results_and_generates_pdf(): void
    {
        $manager = User::where('email', 'dewi.s@bmi.co.id')->firstOrFail();
        Sanctum::actingAs($manager);

        $pendingResult = TestResult::where('status', 'pending_supervisor_review')->firstOrFail();
        $approvedResult = TestResult::where('status', 'approved')->firstOrFail();

        // Unapproved result must be rejected
        $this->postJson('/api/reports/generate', [
            'title' => 'Invalid Unapproved Report',
            'test_result_ids' => [$pendingResult->id],
        ])->assertStatus(422);

        // Approved result generates report + version + PDF
        $genRes = $this->postJson('/api/reports/generate', [
            'title' => 'Official CoA - Shrimp Batch',
            'test_result_ids' => [$approvedResult->id],
        ]);

        $genRes->assertCreated()
            ->assertJsonPath('data.version', 1);

        $reportId = $genRes->json('data.id');
        $pdfRes = $this->get("/api/reports/{$reportId}/pdf");
        $pdfRes->assertOk();
    }
}
