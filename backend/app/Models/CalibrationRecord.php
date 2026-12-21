<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class CalibrationRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'equipment_id',
        'calibration_schedule_id',
        'calibration_date',
        'next_due_date',
        'performed_by',
        'certificate_number',
        'result',
        'status',
        'notes',
        'recorded_by',
    ];

    protected $casts = [
        'calibration_date' => 'date',
        'next_due_date' => 'date',
    ];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(Equipment::class);
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(CalibrationSchedule::class, 'calibration_schedule_id');
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    public function attachments(): MorphMany
    {
        return $this->morphMany(DocumentAttachment::class, 'attachable');
    }
}
