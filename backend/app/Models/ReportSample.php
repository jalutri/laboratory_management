<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReportSample extends Model
{
    use HasFactory;

    protected $fillable = [
        'laboratory_report_id',
        'sample_id',
        'test_result_id',
    ];

    public function report(): BelongsTo
    {
        return $this->belongsTo(LaboratoryReport::class, 'laboratory_report_id');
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
