<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class LaboratoryReportResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'reportNumber' => $this->report_code,
            'title' => $this->title,
            'status' => $this->status,
            'version' => $this->version,
            'hasPdf' => (bool) $this->pdf_path,
            'createdBy' => $this->whenLoaded('creator', fn () => $this->creator?->name),
            'reviewedBy' => $this->whenLoaded('reviewer', fn () => $this->reviewer?->name),
            'approvedBy' => $this->whenLoaded('approver', fn () => $this->approver?->name),
            'approvedAt' => $this->approved_at?->toIso8601String(),
            'results' => $this->whenLoaded('reportSamples', fn () => $this->reportSamples->map(fn ($rs) => [
                'sampleCode' => $rs->sample?->sample_code,
                'productName' => $rs->sample?->product?->name,
                'materialType' => $rs->sample?->materialType?->name,
                'batchNumber' => $rs->sample?->batch_number,
                'receivedDate' => $rs->sample?->received_date?->toDateString(),
                'parameter' => $rs->testResult?->testParameter?->name,
                'method' => $rs->testResult?->testMethod?->standard_reference,
                'value' => $rs->testResult?->numeric_value ?? $rs->testResult?->text_value,
                'unit' => $rs->testResult?->unit,
                'specification' => $rs->testResult?->specification_snapshot['standard_label'] ?? null,
                'evaluation' => $rs->testResult?->evaluation,
                'status' => $rs->testResult?->status,
            ])),
            'versions' => $this->whenLoaded('versions', fn () => $this->versions->map(fn ($v) => [
                'version' => $v->version,
                'title' => $v->title,
                'createdAt' => $v->created_at?->toIso8601String(),
            ])),
            'notes' => $this->notes,
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
