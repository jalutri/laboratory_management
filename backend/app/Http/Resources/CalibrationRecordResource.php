<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class CalibrationRecordResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'equipmentId' => (string) $this->equipment_id,
            'equipmentCode' => $this->whenLoaded('equipment', fn () => $this->equipment?->equipment_code),
            'equipmentName' => $this->whenLoaded('equipment', fn () => $this->equipment?->name),
            'calibrationDate' => $this->calibration_date?->toDateString(),
            'nextDueDate' => $this->next_due_date?->toDateString(),
            'performedBy' => $this->performed_by,
            'certificateNumber' => $this->certificate_number,
            'result' => $this->result,
            'status' => $this->status,
            'notes' => $this->notes,
            'attachment' => $this->whenLoaded('attachments', function () {
                $att = $this->attachments->sortByDesc('id')->first();
                return $att ? [
                    'id' => (string) $att->id,
                    'fileName' => $att->file_name,
                    'mimeType' => $att->mime_type,
                    'fileSize' => $att->file_size,
                ] : null;
            }),
        ];
    }
}
