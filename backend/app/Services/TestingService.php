<?php

namespace App\Services;

use App\Models\Equipment;
use App\Models\EquipmentUsageRecord;
use App\Models\ResultRevision;
use App\Models\Role;
use App\Models\Specification;
use App\Models\TestParameter;
use App\Models\TestRequestParameter;
use App\Models\TestResult;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TestingService
{
    public function __construct(
        private AuditLogService $auditLogService,
        private NotificationService $notificationService
    ) {
    }

    public function recordResult(array $data, User $analyst): TestResult
    {
        return DB::transaction(function () use ($data, $analyst) {
            $reqParam = TestRequestParameter::with(['testRequest.sample', 'testParameter'])
                ->findOrFail($data['test_request_parameter_id']);

            $parameter = $reqParam->testParameter;
            $sample = $reqParam->testRequest->sample;

            // Validate equipment calibration status when required
            $equipment = null;
            if (! empty($data['equipment_id'])) {
                $equipment = Equipment::findOrFail($data['equipment_id']);
                $this->validateEquipmentForTesting($equipment, $parameter);
            } elseif ($parameter->requires_calibrated_equipment) {
                throw ValidationException::withMessages([
                    'equipment_id' => ['This test parameter requires a calibrated equipment reference.'],
                ]);
            }

            // Resolve active versioned specification (product-specific > material-specific > global)
            $spec = $this->resolveApplicableSpecification($parameter->id, $sample->material_type_id, $sample->product_id);

            $previousAttempts = TestResult::where('test_request_parameter_id', $reqParam->id)->count();
            $parentResultId = $data['parent_result_id'] ?? null;

            $numericValue = isset($data['numeric_value']) ? (float) $data['numeric_value'] : null;
            $textValue = $data['text_value'] ?? null;
            $evaluation = $this->evaluateAgainstSpecification($parameter, $spec, $numericValue, $textValue);

            $snapshot = $spec ? [
                'id' => $spec->id,
                'version' => $spec->version,
                'min_value' => $spec->min_value,
                'max_value' => $spec->max_value,
                'expected_text' => $spec->expected_text,
                'standard_label' => $spec->standard_label,
                'effective_from' => $spec->effective_from?->toDateString(),
                'source_reference' => $spec->source_reference,
            ] : null;

            $result = TestResult::create([
                'test_request_parameter_id' => $reqParam->id,
                'sample_id' => $sample->id,
                'test_parameter_id' => $parameter->id,
                'test_method_id' => $data['test_method_id'] ?? $parameter->test_method_id,
                'specification_id' => $spec?->id,
                'specification_version' => $spec?->version,
                'specification_snapshot' => $snapshot,
                'equipment_id' => $equipment?->id,
                'analyst_id' => $analyst->id,
                'attempt_number' => $previousAttempts + 1,
                'is_retest' => $previousAttempts > 0 || ! empty($parentResultId),
                'parent_result_id' => $parentResultId,
                'numeric_value' => $numericValue,
                'text_value' => $textValue,
                'unit' => $data['unit'] ?? $parameter->unit,
                'evaluation' => $evaluation,
                'status' => ! empty($data['submit']) ? TestResult::STATUS_PENDING_SUPERVISOR : TestResult::STATUS_DRAFT,
                'tested_at' => $data['tested_at'] ?? now(),
                'notes' => $data['notes'] ?? null,
            ]);

            if ($equipment) {
                EquipmentUsageRecord::create([
                    'equipment_id' => $equipment->id,
                    'used_by' => $analyst->id,
                    'sample_id' => $sample->id,
                    'test_result_id' => $result->id,
                    'used_at' => $result->tested_at,
                    'purpose' => "{$parameter->name} testing for {$sample->sample_code}",
                ]);
            }

            $reqParam->update(['status' => 'in_progress']);

            $this->auditLogService->record(
                $analyst,
                'Testing',
                'record_test_result',
                "Recorded {$parameter->name} result (attempt #{$result->attempt_number}) for sample {$sample->sample_code}.",
                $result,
                null,
                $result->toArray()
            );

            if (! empty($data['submit'])) {
                $this->notificationService->notifyRole(
                    Role::SUPERVISOR,
                    'result_submitted',
                    'Test Result Submitted for Verification',
                    "Test result #{$result->id} for sample {$sample->sample_code} is awaiting supervisor verification.",
                    "/approvals/{$result->id}"
                );
            }

            return $result->load(['sample', 'testParameter.category', 'testMethod', 'equipment', 'analyst', 'specification']);
        });
    }

    public function updateDraftResult(TestResult $result, array $data, User $actor): TestResult
    {
        return DB::transaction(function () use ($result, $data, $actor) {
            if ($result->status === TestResult::STATUS_APPROVED) {
                throw ValidationException::withMessages([
                    'status' => ['Approved test results cannot be overwritten.'],
                ]);
            }

            $prevNumeric = $result->numeric_value;
            $prevText = $result->text_value;
            $prevStatus = $result->status;

            $numericValue = array_key_exists('numeric_value', $data)
                ? ($data['numeric_value'] !== null ? (float) $data['numeric_value'] : null)
                : $result->numeric_value;
            $textValue = array_key_exists('text_value', $data) ? $data['text_value'] : $result->text_value;

            $evaluation = $this->evaluateAgainstSpecification(
                $result->testParameter,
                $result->specification,
                $numericValue !== null ? (float) $numericValue : null,
                $textValue
            );

            $result->update([
                'numeric_value' => $numericValue,
                'text_value' => $textValue,
                'evaluation' => $evaluation,
                'notes' => $data['notes'] ?? $result->notes,
                'tested_at' => $data['tested_at'] ?? $result->tested_at,
            ]);

            ResultRevision::create([
                'test_result_id' => $result->id,
                'revised_by' => $actor->id,
                'previous_numeric_value' => $prevNumeric,
                'previous_text_value' => $prevText,
                'previous_status' => $prevStatus,
                'new_numeric_value' => $result->numeric_value,
                'new_text_value' => $result->text_value,
                'new_status' => $result->status,
                'reason' => $data['revision_reason'] ?? 'Updated test measurement',
                'revised_at' => now(),
            ]);

            $this->auditLogService->record(
                $actor,
                'Testing',
                'update_test_result',
                "Revised test result #{$result->id}.",
                $result,
                ['numeric_value' => $prevNumeric, 'text_value' => $prevText],
                ['numeric_value' => $result->numeric_value, 'text_value' => $result->text_value],
                $data['revision_reason'] ?? null
            );

            return $result->fresh(['sample', 'testParameter.category', 'testMethod', 'equipment', 'analyst', 'revisions']);
        });
    }

    protected function validateEquipmentForTesting(Equipment $equipment, TestParameter $parameter): void
    {
        if (in_array($equipment->status, ['under_maintenance', 'out_of_service', 'retired'], true)) {
            throw ValidationException::withMessages([
                'equipment_id' => ["Equipment {$equipment->equipment_code} is currently {$equipment->status} and cannot be used."],
            ]);
        }

        if ($parameter->requires_calibrated_equipment) {
            $invalidCalStatuses = ['overdue', 'expired', 'under_calibration', 'out_of_tolerance'];
            if (in_array($equipment->calibration_status, $invalidCalStatuses, true)) {
                throw ValidationException::withMessages([
                    'equipment_id' => ["Equipment {$equipment->equipment_code} has calibration status '{$equipment->calibration_status}' and cannot be used for {$parameter->name}."],
                ]);
            }
        }
    }

    protected function resolveApplicableSpecification(int $parameterId, int $materialTypeId, int $productId): ?Specification
    {
        $today = now()->toDateString();

        $base = Specification::where('test_parameter_id', $parameterId)
            ->where('is_active', true)
            ->where(function ($q) use ($today) {
                $q->whereNull('effective_from')->orWhere('effective_from', '<=', $today);
            })
            ->where(function ($q) use ($today) {
                $q->whereNull('effective_to')->orWhere('effective_to', '>=', $today);
            })
            ->orderByDesc('version');

        return (clone $base)->where('product_id', $productId)->first()
            ?? (clone $base)->where('material_type_id', $materialTypeId)->whereNull('product_id')->first()
            ?? (clone $base)->whereNull('material_type_id')->whereNull('product_id')->first();
    }

    protected function evaluateAgainstSpecification(
        TestParameter $parameter,
        ?Specification $spec,
        ?float $numericValue,
        ?string $textValue
    ): string {
        if (! $spec) {
            return 'pending';
        }

        if ($parameter->data_type === 'numeric' && $numericValue !== null) {
            if ($spec->min_value !== null && $numericValue < (float) $spec->min_value) {
                return 'fail';
            }
            if ($spec->max_value !== null && $numericValue > (float) $spec->max_value) {
                return 'fail';
            }
            return 'pass';
        }

        if ($parameter->data_type === 'qualitative' && $textValue !== null && $spec->expected_text !== null) {
            return strcasecmp(trim($textValue), trim($spec->expected_text)) === 0 ? 'pass' : 'fail';
        }

        return 'pending';
    }
}
