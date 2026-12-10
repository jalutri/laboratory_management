<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\CalibrationRecord;
use App\Models\CalibrationSchedule;
use App\Models\Equipment;
use App\Models\EquipmentUsageRecord;
use App\Models\LaboratoryReport;
use App\Models\MaintenanceRecord;
use App\Models\Product;
use App\Models\ReportSample;
use App\Models\ResultApproval;
use App\Models\ResultRevision;
use App\Models\Role;
use App\Models\Sample;
use App\Models\Specification;
use App\Models\Supplier;
use App\Models\TestMethod;
use App\Models\TestParameter;
use App\Models\TestRequest;
use App\Models\TestRequestParameter;
use App\Models\TestResult;
use App\Models\User;
use Illuminate\Database\Seeder;

class SampleAndWorkflowSeeder extends Seeder
{
    public function run(): void
    {
        $analyst = User::where('email', 'sarah.j@bmi.co.id')->firstOrFail();
        $supervisor = User::where('email', 'ahmad.h@bmi.co.id')->firstOrFail();
        $manager = User::where('email', 'dewi.s@bmi.co.id')->firstOrFail();

        $shrimpProduct = Product::where('code', 'PRD-S01')->firstOrFail();
        $tunaProduct = Product::where('code', 'PRD-F01')->firstOrFail();
        $supplier1 = Supplier::where('code', 'SUP-001')->firstOrFail();
        $supplier2 = Supplier::where('code', 'SUP-002')->firstOrFail();

        $phMeter = Equipment::where('equipment_code', 'EQP-PH-001')->firstOrFail();
        $incubator = Equipment::where('equipment_code', 'EQP-INC-001')->firstOrFail();

        // Sample 1 (Approved workflow end-to-end)
        $sample1 = Sample::updateOrCreate(
            ['sample_code' => 'SMP-2025-0001'],
            [
                'product_id' => $shrimpProduct->id,
                'material_type_id' => $shrimpProduct->material_type_id,
                'supplier_id' => $supplier1->id,
                'batch_number' => 'BTH-BTS-2501',
                'received_date' => now()->subDays(3)->toDateString(),
                'quantity' => 25.50,
                'unit' => 'kg',
                'priority' => 'high',
                'status' => 'approved',
                'notes' => 'Cold-chain intact at -18°C upon arrival.',
                'registered_by' => $analyst->id,
            ]
        );

        $request1 = TestRequest::updateOrCreate(
            ['request_code' => 'REQ-2025-0001'],
            [
                'sample_id' => $sample1->id,
                'requested_by' => $analyst->id,
                'assigned_to' => $analyst->id,
                'priority' => 'high',
                'status' => 'completed',
                'due_date' => now()->subDay()->toDateString(),
            ]
        );

        $phParam = TestParameter::where('code', 'PH')->firstOrFail();
        $phSpec = Specification::where('test_parameter_id', $phParam->id)->first();
        $phMethod = TestMethod::find($phParam->test_method_id);

        $reqParam1 = TestRequestParameter::updateOrCreate(
            ['test_request_id' => $request1->id, 'test_parameter_id' => $phParam->id],
            ['specification_id' => $phSpec?->id, 'status' => 'completed']
        );

        $approvedResult = TestResult::updateOrCreate(
            ['test_request_parameter_id' => $reqParam1->id, 'attempt_number' => 1],
            [
                'sample_id' => $sample1->id,
                'test_parameter_id' => $phParam->id,
                'test_method_id' => $phMethod->id,
                'specification_id' => $phSpec?->id,
                'specification_version' => $phSpec?->version ?? 1,
                'specification_snapshot' => $phSpec ? [
                    'standard_label' => $phSpec->standard_label,
                    'min_value' => $phSpec->min_value,
                    'max_value' => $phSpec->max_value,
                    'source_reference' => $phSpec->source_reference,
                ] : null,
                'equipment_id' => $phMeter->id,
                'analyst_id' => $analyst->id,
                'is_retest' => false,
                'numeric_value' => 6.75,
                'unit' => 'pH',
                'evaluation' => 'pass',
                'status' => 'approved',
                'tested_at' => now()->subDays(2),
                'notes' => 'Duplicate measurement consistent.',
            ]
        );

        ResultApproval::updateOrCreate(
            ['test_result_id' => $approvedResult->id, 'stage' => 'supervisor_verification'],
            [
                'reviewer_id' => $supervisor->id,
                'reviewer_role' => Role::SUPERVISOR,
                'action' => 'verify',
                'from_status' => 'pending_supervisor_review',
                'to_status' => 'pending_manager_approval',
                'comment' => 'Calibration check verified.',
                'reviewed_at' => now()->subDay(),
            ]
        );

        ResultApproval::updateOrCreate(
            ['test_result_id' => $approvedResult->id, 'stage' => 'manager_approval'],
            [
                'reviewer_id' => $manager->id,
                'reviewer_role' => Role::MANAGER,
                'action' => 'approve',
                'from_status' => 'pending_manager_approval',
                'to_status' => 'approved',
                'comment' => 'Approved for final CoA.',
                'reviewed_at' => now()->subHours(12),
            ]
        );

        ResultRevision::updateOrCreate(
            ['test_result_id' => $approvedResult->id, 'new_status' => 'submitted'],
            [
                'revised_by' => $analyst->id,
                'previous_numeric_value' => 6.70,
                'previous_status' => 'draft',
                'new_numeric_value' => 6.75,
                'reason' => 'Updated with second replicate average before submission.',
                'revised_at' => now()->subDays(2),
            ]
        );

        // Approved Report referencing approved result
        $report1 = LaboratoryReport::updateOrCreate(
            ['report_code' => 'RPT-2025-0001'],
            [
                'title' => 'Certificate of Analysis — Black Tiger Shrimp HLSO',
                'status' => 'approved',
                'created_by' => $supervisor->id,
                'reviewed_by' => $supervisor->id,
                'approved_by' => $manager->id,
                'approved_at' => now()->subHours(6),
            ]
        );

        ReportSample::updateOrCreate(
            ['laboratory_report_id' => $report1->id, 'test_result_id' => $approvedResult->id],
            ['sample_id' => $sample1->id]
        );

        // Sample 2 (Submitted, awaiting supervisor verification)
        $sample2 = Sample::updateOrCreate(
            ['sample_code' => 'SMP-2025-0002'],
            [
                'product_id' => $tunaProduct->id,
                'material_type_id' => $tunaProduct->material_type_id,
                'supplier_id' => $supplier2->id,
                'batch_number' => 'BTH-YFT-2502',
                'received_date' => now()->subDay()->toDateString(),
                'quantity' => 15.00,
                'unit' => 'kg',
                'priority' => 'urgent',
                'status' => 'pending_review',
                'registered_by' => $analyst->id,
            ]
        );

        $request2 = TestRequest::updateOrCreate(
            ['request_code' => 'REQ-2025-0002'],
            [
                'sample_id' => $sample2->id,
                'requested_by' => $analyst->id,
                'assigned_to' => $analyst->id,
                'priority' => 'urgent',
                'status' => 'in_progress',
                'due_date' => now()->addDay()->toDateString(),
            ]
        );

        $tpcParam = TestParameter::where('code', 'TPC')->firstOrFail();
        $tpcSpec = Specification::where('test_parameter_id', $tpcParam->id)->first();
        $tpcMethod = TestMethod::find($tpcParam->test_method_id);

        $reqParam2 = TestRequestParameter::updateOrCreate(
            ['test_request_id' => $request2->id, 'test_parameter_id' => $tpcParam->id],
            ['specification_id' => $tpcSpec?->id, 'status' => 'completed']
        );

        TestResult::updateOrCreate(
            ['test_request_parameter_id' => $reqParam2->id, 'attempt_number' => 1],
            [
                'sample_id' => $sample2->id,
                'test_parameter_id' => $tpcParam->id,
                'test_method_id' => $tpcMethod->id,
                'equipment_id' => $incubator->id,
                'analyst_id' => $analyst->id,
                'is_retest' => false,
                'numeric_value' => 125000,
                'unit' => 'CFU/g',
                'evaluation' => 'pass',
                'status' => 'pending_supervisor_review',
                'tested_at' => now()->subHours(4),
            ]
        );

        // Equipment calibration, maintenance & usage
        $schedule = CalibrationSchedule::updateOrCreate(
            ['equipment_id' => $phMeter->id],
            [
                'frequency_days' => 365,
                'next_due_date' => $phMeter->next_calibration_date,
                'assigned_to' => $supervisor->id,
                'status' => 'scheduled',
            ]
        );

        CalibrationRecord::updateOrCreate(
            ['equipment_id' => $phMeter->id, 'certificate_number' => 'CAL-2024-PH001'],
            [
                'calibration_schedule_id' => $schedule->id,
                'calibration_date' => $phMeter->last_calibration_date,
                'next_due_date' => $phMeter->next_calibration_date,
                'performed_by' => 'PT Kalibrasi Nusantara',
                'result' => 'pass',
                'status' => 'valid',
                'recorded_by' => $supervisor->id,
            ]
        );

        MaintenanceRecord::updateOrCreate(
            ['equipment_id' => $incubator->id, 'description' => 'Annual temperature uniformity check and gasket replacement'],
            [
                'maintenance_type' => 'preventive',
                'performed_by' => 'Internal Lab Engineering',
                'scheduled_date' => now()->addDays(10)->toDateString(),
                'cost' => 1500000,
                'status' => 'scheduled',
                'recorded_by' => $supervisor->id,
            ]
        );

        EquipmentUsageRecord::create([
            'equipment_id' => $phMeter->id,
            'used_by' => $analyst->id,
            'sample_id' => $sample1->id,
            'test_result_id' => $approvedResult->id,
            'used_at' => now()->subDays(2),
            'ended_at' => now()->subDays(2)->addMinutes(20),
            'purpose' => 'pH measurement for Black Tiger Shrimp HLSO',
        ]);

        AuditLog::create([
            'user_id' => $manager->id,
            'user_name' => $manager->name,
            'user_role' => Role::MANAGER,
            'module' => 'Approvals',
            'action' => 'approve_result',
            'auditable_type' => TestResult::class,
            'auditable_id' => $approvedResult->id,
            'description' => 'Approved pH test result for sample SMP-2025-0001.',
            'created_at' => now()->subHours(12),
        ]);
    }
}
