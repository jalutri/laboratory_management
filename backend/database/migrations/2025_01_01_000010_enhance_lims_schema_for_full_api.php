<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 100);
            $table->string('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 80);
            $table->string('symbol', 30);
            $table->string('category', 50)->default('general');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('samples', function (Blueprint $table) {
            $table->time('received_time')->nullable()->after('received_date');
            $table->date('production_date')->nullable()->after('batch_number');
            $table->date('expiry_date')->nullable()->after('production_date');
            $table->string('sample_condition', 100)->nullable()->after('unit');
            $table->json('requested_test_categories')->nullable()->after('priority');
        });

        Schema::table('test_parameters', function (Blueprint $table) {
            $table->boolean('requires_calibrated_equipment')->default(false)->after('data_type');
        });

        Schema::table('specifications', function (Blueprint $table) {
            $table->unsignedInteger('version')->default(1)->after('standard_label');
            $table->date('effective_from')->nullable()->after('version');
            $table->date('effective_to')->nullable()->after('effective_from');
            $table->string('source_reference', 150)->nullable()->after('effective_to');
        });

        Schema::table('test_results', function (Blueprint $table) {
            $table->foreignId('specification_id')->nullable()->after('test_method_id')->constrained('specifications')->nullOnDelete();
            $table->unsignedInteger('specification_version')->nullable()->after('specification_id');
            $table->json('specification_snapshot')->nullable()->after('specification_version');
        });

        Schema::table('equipment', function (Blueprint $table) {
            $table->foreignId('responsible_person_id')->nullable()->after('location')->constrained('users')->nullOnDelete();
        });

        Schema::table('laboratory_reports', function (Blueprint $table) {
            $table->unsignedInteger('version')->default(1)->after('status');
            $table->string('pdf_path', 500)->nullable()->after('version');
        });

        Schema::create('report_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('laboratory_report_id')->constrained('laboratory_reports')->cascadeOnDelete();
            $table->unsignedInteger('version');
            $table->string('title', 200);
            $table->json('snapshot');
            $table->string('pdf_path', 500)->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['laboratory_report_id', 'version']);
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->json('previous_value')->nullable()->after('description');
            $table->json('new_value')->nullable()->after('previous_value');
            $table->text('reason')->nullable()->after('new_value');
        });
    }

    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropColumn(['previous_value', 'new_value', 'reason']);
        });
        Schema::dropIfExists('report_versions');
        Schema::table('laboratory_reports', function (Blueprint $table) {
            $table->dropColumn(['version', 'pdf_path']);
        });
        Schema::table('equipment', function (Blueprint $table) {
            $table->dropForeign(['responsible_person_id']);
            $table->dropColumn('responsible_person_id');
        });
        Schema::table('test_results', function (Blueprint $table) {
            $table->dropForeign(['specification_id']);
            $table->dropColumn(['specification_id', 'specification_version', 'specification_snapshot']);
        });
        Schema::table('specifications', function (Blueprint $table) {
            $table->dropColumn(['version', 'effective_from', 'effective_to', 'source_reference']);
        });
        Schema::table('test_parameters', function (Blueprint $table) {
            $table->dropColumn('requires_calibrated_equipment');
        });
        Schema::table('samples', function (Blueprint $table) {
            $table->dropColumn(['received_time', 'production_date', 'expiry_date', 'sample_condition', 'requested_test_categories']);
        });
        Schema::dropIfExists('units');
        Schema::dropIfExists('departments');
    }
};
