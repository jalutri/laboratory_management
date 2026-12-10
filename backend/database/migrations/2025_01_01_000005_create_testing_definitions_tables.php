<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('test_parameters', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->foreignId('test_category_id')->constrained('test_categories')->restrictOnDelete();
            $table->foreignId('test_method_id')->nullable()->constrained('test_methods')->nullOnDelete();
            $table->string('name', 120);
            $table->string('unit', 30);
            $table->enum('data_type', ['numeric', 'qualitative'])->default('numeric');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['test_category_id', 'is_active']);
        });

        Schema::create('specifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('test_parameter_id')->constrained('test_parameters')->cascadeOnDelete();
            $table->foreignId('material_type_id')->nullable()->constrained('material_types')->nullOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->decimal('min_value', 14, 4)->nullable();
            $table->decimal('max_value', 14, 4)->nullable();
            $table->string('expected_text', 100)->nullable();
            $table->string('standard_label', 150);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['test_parameter_id', 'material_type_id', 'is_active'], 'spec_param_material_active_idx');
        });

        Schema::create('test_request_parameters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('test_request_id')->constrained('test_requests')->cascadeOnDelete();
            $table->foreignId('test_parameter_id')->constrained('test_parameters')->restrictOnDelete();
            $table->foreignId('specification_id')->nullable()->constrained('specifications')->nullOnDelete();
            $table->enum('status', ['pending', 'in_progress', 'completed', 'retest'])->default('pending')->index();
            $table->timestamps();

            $table->unique(['test_request_id', 'test_parameter_id'], 'trp_request_param_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('test_request_parameters');
        Schema::dropIfExists('specifications');
        Schema::dropIfExists('test_parameters');
    }
};
