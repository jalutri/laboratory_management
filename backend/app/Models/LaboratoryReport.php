<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class LaboratoryReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'report_code',
        'title',
        'status',
        'version',
        'pdf_path',
        'created_by',
        'reviewed_by',
        'approved_by',
        'approved_at',
        'published_at',
        'notes',
    ];

    protected $casts = [
        'version' => 'integer',
        'approved_at' => 'datetime',
        'published_at' => 'datetime',
    ];

    public function versions(): HasMany
    {
        return $this->hasMany(ReportVersion::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function reportSamples(): HasMany
    {
        return $this->hasMany(ReportSample::class);
    }

    public function attachments(): MorphMany
    {
        return $this->morphMany(DocumentAttachment::class, 'attachable');
    }
}
