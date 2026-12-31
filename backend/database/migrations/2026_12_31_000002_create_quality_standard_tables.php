<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quality_standards', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('name', 180);
            $table->text('description')->nullable();
            $table->foreignId('owner_department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->string('status', 20)->default('active')->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('quality_standard_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quality_standard_id')->constrained('quality_standards')->cascadeOnDelete();
            $table->string('revision_number', 30);
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->string('status', 20)->default('DRAFT'); // DRAFT, IN_REVIEW, ACTIVE, OBSOLETE
            $table->text('change_reason')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();

            $table->unique(['quality_standard_id', 'revision_number'], 'qsr_standard_rev_unique');
            $table->index(['status', 'effective_from', 'effective_to'], 'qsr_status_effective_idx');
        });

        Schema::create('quality_standard_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('revision_id')->constrained('quality_standard_revisions')->cascadeOnDelete();
            $table->string('code', 10); // A, B, C
            $table->string('name', 120);
            $table->unsignedSmallInteger('sort_order')->default(1);
            $table->text('description')->nullable();
            $table->timestamps();

            $table->unique(['revision_id', 'code'], 'qss_revision_code_unique');
            $table->index(['revision_id', 'sort_order'], 'qss_revision_sort_idx');
        });

        Schema::create('quality_standard_scopes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('section_id')->constrained('quality_standard_sections')->cascadeOnDelete();
            $table->foreignId('product_group_id')->nullable()->constrained('product_groups')->restrictOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->restrictOnDelete();
            $table->string('scope_level', 20); // PRODUCT_GROUP, PRODUCT
            $table->text('notes')->nullable();
            $table->timestamps();

            // MariaDB/MySQL allows multiple NULLs in UNIQUE indexes, preventing duplicate group or product scopes per section.
            $table->unique(['section_id', 'product_group_id'], 'qssc_section_group_unique');
            $table->unique(['section_id', 'product_id'], 'qssc_section_product_unique');
            $table->index(['section_id', 'scope_level'], 'qssc_section_level_idx');
        });

        Schema::create('qc_frequency_rules', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('event_type', 30)->index(); // INCOMING, PRODUCTION_DATE, CONTAINER
            $table->boolean('per_supplier')->default(false);
            $table->boolean('per_product_type')->default(false);
            $table->boolean('per_product_size')->default(false);
            $table->text('description');
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('qc_sampling_plans', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->decimal('sample_count', 10, 2)->nullable();
            $table->string('quantity_type', 20)->default('EXACT'); // EXACT, MINIMUM, CONDITIONAL, TEXT
            $table->string('reference_standard', 150)->nullable();
            $table->string('quantity_description', 255);
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('qc_sampling_plans');
        Schema::dropIfExists('qc_frequency_rules');
        Schema::dropIfExists('quality_standard_scopes');
        Schema::dropIfExists('quality_standard_sections');
        Schema::dropIfExists('quality_standard_revisions');
        Schema::dropIfExists('quality_standards');
    }
};
