<?php

namespace Tests\Feature;

use App\Models\Equipment;
use App\Models\MaterialType;
use App\Models\Product;
use App\Models\Supplier;
use App\Models\TestParameter;
use App\Models\TestResult;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SampleAndTestingApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_analyst_can_register_sample_and_assign_testing(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        Sanctum::actingAs($analyst);

        $product = Product::firstOrFail();
        $material = MaterialType::firstOrFail();
        $supplier = Supplier::firstOrFail();

        $res = $this->postJson('/api/samples', [
            'product_id' => $product->id,
            'material_type_id' => $material->id,
            'supplier_id' => $supplier->id,
            'batch_number' => 'BTH-TEST-99',
            'received_date' => '2025-12-09',
            'received_time' => '08:30',
            'quantity' => 12.5,
            'unit' => 'kg',
            'sample_condition' => 'Frozen -18C',
            'priority' => 'high',
            'requested_test_categories' => ['microbiology', 'chemical'],
        ]);

        $res->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.batchNumber', 'BTH-TEST-99');

        $sampleId = $res->json('data.id');
        $phParam = TestParameter::where('code', 'PH')->firstOrFail();

        $assignRes = $this->postJson("/api/samples/{$sampleId}/assign-testing", [
            'assigned_to' => $analyst->id,
            'parameter_ids' => [$phParam->id],
        ]);

        $assignRes->assertCreated()
            ->assertJsonPath('success', true);
    }

    public function test_equipment_calibration_validation_blocks_overdue_equipment(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        Sanctum::actingAs($analyst);

        $equipment = Equipment::where('equipment_code', 'EQP-PH-001')->firstOrFail();
        $equipment->update(['calibration_status' => 'overdue']);

        $reqParamId = \App\Models\TestRequestParameter::firstOrFail()->id;

        $res = $this->postJson('/api/test-results', [
            'test_request_parameter_id' => $reqParamId,
            'equipment_id' => $equipment->id,
            'numeric_value' => 6.8,
        ]);

        $res->assertStatus(422)
            ->assertJsonValidationErrors(['equipment_id']);
    }

    public function test_test_result_preserves_specification_snapshot_and_revisions(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        Sanctum::actingAs($analyst);

        $reqParamId = \App\Models\TestRequestParameter::firstOrFail()->id;
        $equipment = Equipment::where('equipment_code', 'EQP-PH-001')->firstOrFail();

        $createRes = $this->postJson('/api/test-results', [
            'test_request_parameter_id' => $reqParamId,
            'equipment_id' => $equipment->id,
            'numeric_value' => 6.5,
            'submit' => false,
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.specificationVersion', 1);

        $resultId = $createRes->json('data.id');

        // Update draft and verify historical revision is recorded
        $updateRes = $this->putJson("/api/test-results/{$resultId}", [
            'numeric_value' => 6.9,
            'revision_reason' => 'Corrected reading from bench log',
        ]);

        $updateRes->assertOk()
            ->assertJsonPath('data.numericValue', 6.9);

        $this->assertDatabaseHas('result_revisions', [
            'test_result_id' => $resultId,
            'reason' => 'Corrected reading from bench log',
        ]);
    }
}
