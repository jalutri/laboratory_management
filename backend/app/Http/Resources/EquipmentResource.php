<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class EquipmentResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'equipmentCode' => $this->equipment_code,
            'name' => $this->name,
            'category' => $this->whenLoaded('category', fn () => $this->category?->name),
            'brand' => $this->manufacturer,
            'model' => $this->model,
            'serialNumber' => $this->serial_number,
            'location' => $this->location,
            'responsiblePerson' => $this->whenLoaded('responsiblePerson', fn () => $this->responsiblePerson?->name),
            'operationalStatus' => $this->status,
            'calibrationStatus' => $this->calibration_status,
            'lastCalibrationDate' => $this->last_calibration_date?->toDateString(),
            'nextCalibrationDueDate' => $this->next_calibration_date?->toDateString(),
            'purchaseDate' => $this->purchase_date?->toDateString(),
            'warrantyExpiry' => $this->warranty_expiry?->toDateString(),
            'notes' => $this->notes,
        ];
    }
}
