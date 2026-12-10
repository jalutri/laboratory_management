<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TestResult extends Model
{
    use HasFactory;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_PENDING_SUPERVISOR = 'pending_supervisor_review';
    public const STATUS_RETURNED_BY_SUPERVISOR = 'returned_by_supervisor';
    public const STATUS_PENDING_MANAGER = 'pending_manager_approval';
    public const STATUS_RETURNED_BY_MANAGER = 'returned_by_manager';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_RETEST_REQUIRED = 'retest_required';

    protected $fillable = [
        'test_request_parameter_id',
        'sample_id',
        'test_parameter_id',
        'test_method_id',
        'specification_id',
        'specification_version',
        'specification_snapshot',
        'equipment_id',
        'analyst_id',
        'attempt_number',
        'is_retest',
        'parent_result_id',
        'numeric_value',
        'text_value',
        'unit',
        'evaluation',
        'status',
        'tested_at',
        'notes',
    ];

    protected $casts = [
        'is_retest' => 'boolean',
        'attempt_number' => 'integer',
        'specification_version' => 'integer',
        'numeric_value' => 'decimal:4',
        'specification_snapshot' => 'array',
        'tested_at' => 'datetime',
    ];

    public function specification(): BelongsTo
    {
        return $this->belongsTo(Specification::class);
    }

    public function testRequestParameter(): BelongsTo
    {
        return $this->belongsTo(TestRequestParameter::class);
    }

    public function sample(): BelongsTo
    {
        return $this->belongsTo(Sample::class);
    }

    public function testParameter(): BelongsTo
    {
        return $this->belongsTo(TestParameter::class);
    }

    public function testMethod(): BelongsTo
    {
        return $this->belongsTo(TestMethod::class);
    }

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(Equipment::class);
    }

    public function analyst(): BelongsTo
    {
        return $this->belongsTo(User::class, 'analyst_id');
    }

    public function parentResult(): BelongsTo
    {
        return $this->belongsTo(TestResult::class, 'parent_result_id');
    }

    public function retests(): HasMany
    {
        return $this->hasMany(TestResult::class, 'parent_result_id');
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(ResultApproval::class);
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(ResultRevision::class);
    }
}
