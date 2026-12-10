<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class TestRequestResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'requestCode' => $this->request_code,
            'sampleId' => (string) $this->sample_id,
            'sampleCode' => $this->whenLoaded('sample', fn () => $this->sample?->sample_code),
            'priority' => $this->priority,
            'status' => $this->status,
            'dueDate' => $this->due_date?->toDateString(),
            'assignedTo' => $this->whenLoaded('assignee', fn () => $this->assignee?->name),
            'parameters' => $this->whenLoaded('parameters', fn () => $this->parameters->map(fn ($p) => [
                'id' => (string) $p->id,
                'parameterId' => (string) $p->test_parameter_id,
                'name' => $p->testParameter?->name,
                'unit' => $p->testParameter?->unit,
                'status' => $p->status,
            ])),
            'notes' => $this->notes,
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
