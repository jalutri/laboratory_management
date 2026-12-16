<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class TestResultResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'sampleId' => (string) $this->sample_id,
            'sampleCode' => $this->whenLoaded('sample', fn () => $this->sample?->sample_code),
            'productName' => $this->whenLoaded('sample', fn () => $this->sample?->product?->name),
            'materialType' => $this->whenLoaded('sample', fn () => $this->sample?->materialType?->name),
            'parameter' => $this->whenLoaded('testParameter', fn () => [
                'id' => (string) $this->testParameter->id,
                'code' => $this->testParameter->code,
                'name' => $this->testParameter->name,
                'category' => $this->testParameter->category?->code,
            ]),
            'method' => $this->whenLoaded('testMethod', fn () => [
                'id' => (string) $this->testMethod->id,
                'code' => $this->testMethod->code,
                'name' => $this->testMethod->name,
                'standardReference' => $this->testMethod->standard_reference,
            ]),
            'equipment' => $this->whenLoaded('equipment', fn () => $this->equipment ? [
                'id' => (string) $this->equipment->id,
                'equipmentCode' => $this->equipment->equipment_code,
                'name' => $this->equipment->name,
                'calibrationStatus' => $this->equipment->calibration_status,
            ] : null),
            'attemptNumber' => $this->attempt_number,
            'isRetest' => (bool) $this->is_retest,
            'parentResultId' => $this->parent_result_id ? (string) $this->parent_result_id : null,
            'numericValue' => $this->numeric_value !== null ? (float) $this->numeric_value : null,
            'textValue' => $this->text_value,
            'unit' => $this->unit,
            'specificationVersion' => $this->specification_version,
            'specificationSnapshot' => $this->specification_snapshot,
            'evaluation' => $this->evaluation,
            'status' => $this->status,
            'analyst' => $this->whenLoaded('analyst', fn () => $this->analyst?->name),
            'testedAt' => $this->tested_at?->toIso8601String(),
            'notes' => $this->notes,
            'approvals' => $this->whenLoaded('approvals', fn () => $this->approvals->map(fn ($a) => [
                'id' => (string) $a->id,
                'stage' => $a->stage,
                'action' => $a->action,
                'fromStatus' => $a->from_status,
                'toStatus' => $a->to_status,
                'reviewer' => $a->reviewer?->name,
                'reviewerRole' => $a->reviewer_role,
                'comment' => $a->comment,
                'reviewedAt' => $a->reviewed_at?->toIso8601String(),
            ])),
            'revisions' => $this->whenLoaded('revisions', fn () => $this->revisions->map(fn ($r) => [
                'id' => (string) $r->id,
                'previousNumericValue' => $r->previous_numeric_value,
                'previousTextValue' => $r->previous_text_value,
                'previousStatus' => $r->previous_status,
                'newNumericValue' => $r->new_numeric_value,
                'newTextValue' => $r->new_text_value,
                'newStatus' => $r->new_status,
                'reason' => $r->reason,
                'revisedAt' => $r->revised_at?->toIso8601String(),
            ])),
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
