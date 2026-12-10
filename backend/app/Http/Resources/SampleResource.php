<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class SampleResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'sampleCode' => $this->sample_code,
            'product' => $this->whenLoaded('product', fn () => [
                'id' => (string) $this->product->id,
                'code' => $this->product->code,
                'name' => $this->product->name,
                'scientificName' => $this->product->scientific_name,
            ]),
            'materialType' => $this->whenLoaded('materialType', fn () => [
                'id' => (string) $this->materialType->id,
                'code' => $this->materialType->code,
                'name' => $this->materialType->name,
            ]),
            'supplier' => $this->whenLoaded('supplier', fn () => [
                'id' => (string) $this->supplier->id,
                'code' => $this->supplier->code,
                'name' => $this->supplier->name,
            ]),
            'batchNumber' => $this->batch_number,
            'productionDate' => $this->production_date?->toDateString(),
            'expiryDate' => $this->expiry_date?->toDateString(),
            'receivedDate' => $this->received_date?->toDateString(),
            'receivedTime' => $this->received_time,
            'quantity' => (float) $this->quantity,
            'unit' => $this->unit,
            'sampleCondition' => $this->sample_condition,
            'priority' => $this->priority,
            'requestedTestCategories' => $this->requested_test_categories ?? [],
            'status' => $this->status,
            'notes' => $this->notes,
            'receivedBy' => $this->whenLoaded('registeredByUser', fn () => $this->registeredByUser?->name),
            'attachments' => $this->whenLoaded('attachments', fn () => $this->attachments->map(fn ($att) => [
                'id' => (string) $att->id,
                'fileName' => $att->file_name,
                'mimeType' => $att->mime_type,
                'fileSize' => $att->file_size,
            ])),
            'testRequests' => TestRequestResource::collection($this->whenLoaded('testRequests')),
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
