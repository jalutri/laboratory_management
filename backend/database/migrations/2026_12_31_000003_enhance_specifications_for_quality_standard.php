<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('specifications', function (Blueprint $table) {
            if (! Schema::hasColumn('specifications', 'standard_scope_id')) {
                $table->foreignId('standard_scope_id')
                    ->nullable()
                    ->after('id')
                    ->constrained('quality_standard_scopes')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('specifications', 'test_method_id')) {
                $table->foreignId('test_method_id')
                    ->nullable()
                    ->after('test_parameter_id')
                    ->constrained('test_methods')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('specifications', 'frequency_rule_id')) {
                $table->foreignId('frequency_rule_id')
                    ->nullable()
                    ->after('product_id')
                    ->constrained('qc_frequency_rules')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('specifications', 'sampling_plan_id')) {
                $table->foreignId('sampling_plan_id')
                    ->nullable()
                    ->after('frequency_rule_id')
                    ->constrained('qc_sampling_plans')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('specifications', 'lab_type')) {
                $table->string('lab_type', 20)->nullable()->after('sampling_plan_id'); // internal, external
            }

            if (! Schema::hasColumn('specifications', 'criterion_type')) {
                $table->string('criterion_type', 20)->default('numeric')->after('lab_type'); // numeric, qualitative, identity
            }

            if (! Schema::hasColumn('specifications', 'comparison_operator')) {
                $table->string('comparison_operator', 10)->nullable()->after('criterion_type'); // LT, LTE, EQ, GT, GTE, BETWEEN
            }

            if (! Schema::hasColumn('specifications', 'basis_quantity')) {
                $table->decimal('basis_quantity', 12, 4)->nullable()->after('expected_text');
            }

            if (! Schema::hasColumn('specifications', 'basis_unit')) {
                $table->string('basis_unit', 20)->nullable()->after('basis_quantity');
            }

            $table->index(['standard_scope_id', 'test_parameter_id', 'is_active'], 'spec_scope_param_active_idx');
            $table->index('lab_type', 'spec_lab_type_idx');
        });
    }

    public function down(): void
    {
        Schema::table('specifications', function (Blueprint $table) {
            if (DB::getDriverName() !== 'sqlite') {
                $table->dropForeign(['standard_scope_id']);
                $table->dropForeign(['test_method_id']);
                $table->dropForeign(['frequency_rule_id']);
                $table->dropForeign(['sampling_plan_id']);
            }
            $table->dropIndex('spec_scope_param_active_idx');
            $table->dropIndex('spec_lab_type_idx');

            $table->dropColumn([
                'standard_scope_id',
                'test_method_id',
                'frequency_rule_id',
                'sampling_plan_id',
                'lab_type',
                'criterion_type',
                'comparison_operator',
                'basis_quantity',
                'basis_unit',
            ]);
        });
    }
};
