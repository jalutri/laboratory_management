<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ResultRevision extends Model
{
    use HasFactory;

    protected $fillable = [
        'test_result_id',
        'revised_by',
        'previous_numeric_value',
        'previous_text_value',
        'previous_status',
        'new_numeric_value',
        'new_text_value',
        'new_status',
        'reason',
        'revised_at',
    ];

    protected $casts = [
        'previous_numeric_value' => 'decimal:4',
        'new_numeric_value' => 'decimal:4',
        'revised_at' => 'datetime',
    ];

    public function testResult(): BelongsTo
    {
        return $this->belongsTo(TestResult::class);
    }

    public function reviser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revised_by');
    }
}
