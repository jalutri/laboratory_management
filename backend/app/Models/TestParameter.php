<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TestParameter extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'test_category_id',
        'test_method_id',
        'name',
        'unit',
        'data_type',
        'requires_calibrated_equipment',
        'is_active',
    ];

    protected $casts = [
        'requires_calibrated_equipment' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(TestCategory::class, 'test_category_id');
    }

    public function method(): BelongsTo
    {
        return $this->belongsTo(TestMethod::class, 'test_method_id');
    }

    public function specifications(): HasMany
    {
        return $this->hasMany(Specification::class);
    }

    public function testResults(): HasMany
    {
        return $this->hasMany(TestResult::class);
    }
}
