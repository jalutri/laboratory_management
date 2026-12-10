<?php

namespace App\Http\Requests\Samples;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSampleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'product_id' => ['sometimes', 'integer', 'exists:products,id'],
            'material_type_id' => ['sometimes', 'integer', 'exists:material_types,id'],
            'supplier_id' => ['sometimes', 'integer', 'exists:suppliers,id'],
            'batch_number' => ['sometimes', 'string', 'max:80'],
            'production_date' => ['nullable', 'date'],
            'expiry_date' => ['nullable', 'date'],
            'received_date' => ['sometimes', 'date'],
            'received_time' => ['nullable', 'date_format:H:i'],
            'quantity' => ['sometimes', 'numeric', 'gt:0'],
            'unit' => ['sometimes', 'string', 'max:20'],
            'sample_condition' => ['nullable', 'string', 'max:100'],
            'priority' => ['sometimes', 'in:low,normal,high,urgent'],
            'status' => ['sometimes', 'in:registered,in_testing,pending_review,approved,rejected,retesting'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
