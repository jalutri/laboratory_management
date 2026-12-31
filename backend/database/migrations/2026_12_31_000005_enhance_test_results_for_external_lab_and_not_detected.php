<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('test_results', function (Blueprint $table) {
            if (! Schema::hasColumn('test_results', 'is_not_detected')) {
                $table->boolean('is_not_detected')->default(false)->after('text_value');
            }

            if (! Schema::hasColumn('test_results', 'lab_type')) {
                $table->string('lab_type', 20)->default('internal')->after('evaluation'); // internal, external
            }

            if (! Schema::hasColumn('test_results', 'external_tester_name')) {
                $table->string('external_tester_name', 150)->nullable()->after('lab_type');
            }

            if (! Schema::hasColumn('test_results', 'external_notes')) {
                $table->text('external_notes')->nullable()->after('external_tester_name');
            }

            // Separate columns for externally reported values so actual internal test results are never overwritten.
            if (! Schema::hasColumn('test_results', 'external_numeric_value')) {
                $table->decimal('external_numeric_value', 14, 4)->nullable()->after('external_notes');
            }

            if (! Schema::hasColumn('test_results', 'external_text_value')) {
                $table->string('external_text_value', 120)->nullable()->after('external_numeric_value');
            }

            if (! Schema::hasColumn('test_results', 'external_evaluation')) {
                $table->string('external_evaluation', 20)->nullable()->after('external_text_value'); // pass, fail, pending
            }

            if (! Schema::hasColumn('test_results', 'external_modified_by')) {
                $table->foreignId('external_modified_by')
                    ->nullable()
                    ->after('external_evaluation')
                    ->constrained('users')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('test_results', 'external_modified_at')) {
                $table->timestamp('external_modified_at')->nullable()->after('external_modified_by');
            }

            if (! Schema::hasColumn('test_results', 'external_modification_reason')) {
                $table->text('external_modification_reason')->nullable()->after('external_modified_at');
            }

            $table->index('lab_type', 'test_results_lab_type_idx');
        });
    }

    public function down(): void
    {
        Schema::table('test_results', function (Blueprint $table) {
            if (DB::getDriverName() !== 'sqlite') {
                $table->dropForeign(['external_modified_by']);
            }
            $table->dropIndex('test_results_lab_type_idx');

            $table->dropColumn([
                'is_not_detected',
                'lab_type',
                'external_tester_name',
                'external_notes',
                'external_numeric_value',
                'external_text_value',
                'external_evaluation',
                'external_modified_by',
                'external_modified_at',
                'external_modification_reason',
            ]);
        });
    }
};
