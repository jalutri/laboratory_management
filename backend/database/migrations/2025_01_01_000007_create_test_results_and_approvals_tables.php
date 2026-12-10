<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('test_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('test_request_parameter_id')->constrained('test_request_parameters')->cascadeOnDelete();
            $table->foreignId('sample_id')->constrained('samples')->cascadeOnDelete();
            $table->foreignId('test_parameter_id')->constrained('test_parameters')->restrictOnDelete();
            $table->foreignId('test_method_id')->constrained('test_methods')->restrictOnDelete();
            $table->foreignId('equipment_id')->nullable()->constrained('equipment')->nullOnDelete();
            $table->foreignId('analyst_id')->constrained('users')->restrictOnDelete();
            $table->unsignedInteger('attempt_number')->default(1);
            $table->boolean('is_retest')->default(false);
            $table->foreignId('parent_result_id')->nullable()->constrained('test_results')->nullOnDelete();
            $table->decimal('numeric_value', 14, 4)->nullable();
            $table->string('text_value', 120)->nullable();
            $table->string('unit', 30);
            $table->enum('evaluation', ['pass', 'fail', 'pending'])->default('pending')->index();
            $table->string('status', 50)->default('draft')->index();
            $table->timestamp('tested_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['sample_id', 'test_parameter_id']);
            $table->index(['analyst_id', 'status']);
        });

        Schema::create('result_approvals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('test_result_id')->constrained('test_results')->cascadeOnDelete();
            $table->foreignId('reviewer_id')->constrained('users')->restrictOnDelete();
            $table->string('reviewer_role', 50);
            $table->enum('stage', ['supervisor_verification', 'manager_approval']);
            $table->enum('action', ['verify', 'return', 'approve', 'reject', 'request_retest']);
            $table->string('from_status', 40);
            $table->string('to_status', 40);
            $table->text('comment')->nullable();
            $table->timestamp('reviewed_at');
            $table->timestamps();

            $table->index(['test_result_id', 'reviewed_at']);
        });

        Schema::create('result_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('test_result_id')->constrained('test_results')->cascadeOnDelete();
            $table->foreignId('revised_by')->constrained('users')->restrictOnDelete();
            $table->decimal('previous_numeric_value', 14, 4)->nullable();
            $table->string('previous_text_value', 120)->nullable();
            $table->string('previous_status', 40);
            $table->decimal('new_numeric_value', 14, 4)->nullable();
            $table->string('new_text_value', 120)->nullable();
            $table->string('new_status', 40);
            $table->text('reason')->nullable();
            $table->timestamp('revised_at');
            $table->timestamps();

            $table->index(['test_result_id', 'revised_at']);
        });

        Schema::create('equipment_usage_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment')->cascadeOnDelete();
            $table->foreignId('used_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('sample_id')->nullable()->constrained('samples')->nullOnDelete();
            $table->foreignId('test_result_id')->nullable()->constrained('test_results')->nullOnDelete();
            $table->timestamp('used_at');
            $table->timestamp('ended_at')->nullable();
            $table->string('purpose', 200);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['equipment_id', 'used_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('equipment_usage_records');
        Schema::dropIfExists('result_revisions');
        Schema::dropIfExists('result_approvals');
        Schema::dropIfExists('test_results');
    }
};
