<?php

namespace App\Http\Requests\Samples;

use Illuminate\Foundation\Http\FormRequest;

class StoreSampleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'material_type_id' => ['required', 'integer', 'exists:material_types,id'],
            'supplier_id' => ['required', 'integer', 'exists:suppliers,id'],
            'batch_number' => ['required', 'string', 'max:80'],
            'production_date' => ['nullable', 'date'],
            'expiry_date' => ['nullable', 'date', 'after_or_equal:production_date'],
            'received_date' => ['required', 'date'],
            'received_time' => ['nullable', 'date_format:H:i'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'unit' => ['required', 'string', 'max:20'],
            'sample_condition' => ['nullable', 'string', 'max:100'],
            'priority' => ['required', 'in:low,normal,high,urgent'],
            'requested_test_categories' => ['required', 'array', 'min:1'],
            'requested_test_categories.*' => ['string', 'in:microbiology,chemical,physical'],
            'notes' => ['nullable', 'string'],
            'attachments' => ['nullable', 'array'],
            'attachments.*' => ['file', 'max:5120', 'mimes:pdf,jpg,jpeg,png,csv,xlsx'],
        ];
    }
}
