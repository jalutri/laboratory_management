<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('laboratory_reports', function (Blueprint $table) {
            $table->id();
            $table->string('report_code', 40)->unique();
            $table->string('title', 200);
            $table->enum('status', ['draft', 'pending_review', 'approved', 'published', 'archived'])
                ->default('draft')
                ->index();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('report_samples', function (Blueprint $table) {
            $table->id();
            $table->foreignId('laboratory_report_id')->constrained('laboratory_reports')->cascadeOnDelete();
            $table->foreignId('sample_id')->constrained('samples')->restrictOnDelete();
            $table->foreignId('test_result_id')->constrained('test_results')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['laboratory_report_id', 'test_result_id'], 'report_sample_result_unique');
        });

        Schema::create('document_attachments', function (Blueprint $table) {
            $table->id();
            $table->morphs('attachable');
            $table->string('file_name', 255);
            $table->string('file_path', 500);
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size');
            $table->foreignId('uploaded_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('document_attachments');
        Schema::dropIfExists('report_samples');
        Schema::dropIfExists('laboratory_reports');
    }
};
