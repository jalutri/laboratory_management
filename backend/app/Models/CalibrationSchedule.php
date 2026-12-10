<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CalibrationSchedule extends Model
{
    use HasFactory;

    protected $fillable = [
        'equipment_id',
        'frequency_days',
        'next_due_date',
        'assigned_to',
        'status',
        'notes',
    ];

    protected $casts = [
        'next_due_date' => 'date',
    ];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(Equipment::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function records(): HasMany
    {
        return $this->hasMany(CalibrationRecord::class);
    }
}
