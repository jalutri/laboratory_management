<?php

namespace App\Http\Requests\Testing;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTestResultRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'numeric_value' => ['nullable', 'numeric'],
            'text_value' => ['nullable', 'string', 'max:120'],
            'tested_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'revision_reason' => ['nullable', 'string', 'max:500'],
        ];
    }
}
