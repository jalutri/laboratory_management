<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Sample extends Model
{
    use HasFactory;

    protected $fillable = [
        'sample_code',
        'product_id',
        'material_type_id',
        'supplier_id',
        'batch_number',
        'production_date',
        'expiry_date',
        'received_date',
        'received_time',
        'quantity',
        'unit',
        'sample_condition',
        'priority',
        'requested_test_categories',
        'status',
        'notes',
        'registered_by',
    ];

    protected $casts = [
        'received_date' => 'date',
        'production_date' => 'date',
        'expiry_date' => 'date',
        'quantity' => 'decimal:2',
        'requested_test_categories' => 'array',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function materialType(): BelongsTo
    {
        return $this->belongsTo(MaterialType::class);
    }

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    public function registeredByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }

    public function testRequests(): HasMany
    {
        return $this->hasMany(TestRequest::class);
    }

    public function testResults(): HasMany
    {
        return $this->hasMany(TestResult::class);
    }

    public function attachments(): MorphMany
    {
        return $this->morphMany(DocumentAttachment::class, 'attachable');
    }
}
