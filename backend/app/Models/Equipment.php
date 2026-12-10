<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Equipment extends Model
{
    use HasFactory;

    protected $table = 'equipment';

    protected $fillable = [
        'equipment_code',
        'equipment_category_id',
        'name',
        'manufacturer',
        'model',
        'serial_number',
        'location',
        'responsible_person_id',
        'status',
        'calibration_status',
        'last_calibration_date',
        'next_calibration_date',
        'purchase_date',
        'warranty_expiry',
        'notes',
    ];

    protected $casts = [
        'last_calibration_date' => 'date',
        'next_calibration_date' => 'date',
        'purchase_date' => 'date',
        'warranty_expiry' => 'date',
    ];

    public function responsiblePerson(): BelongsTo
    {
        return $this->belongsTo(User::class, 'responsible_person_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(EquipmentCategory::class, 'equipment_category_id');
    }

    public function usageRecords(): HasMany
    {
        return $this->hasMany(EquipmentUsageRecord::class);
    }

    public function calibrationSchedules(): HasMany
    {
        return $this->hasMany(CalibrationSchedule::class);
    }

    public function calibrationRecords(): HasMany
    {
        return $this->hasMany(CalibrationRecord::class);
    }

    public function maintenanceRecords(): HasMany
    {
        return $this->hasMany(MaintenanceRecord::class);
    }
}
