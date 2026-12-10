<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EquipmentUsageRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'equipment_id',
        'used_by',
        'sample_id',
        'test_result_id',
        'used_at',
        'ended_at',
        'purpose',
        'notes',
    ];

    protected $casts = [
        'used_at' => 'datetime',
        'ended_at' => 'datetime',
    ];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(Equipment::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'used_by');
    }

    public function sample(): BelongsTo
    {
        return $this->belongsTo(Sample::class);
    }

    public function testResult(): BelongsTo
    {
        return $this->belongsTo(TestResult::class);
    }
}
