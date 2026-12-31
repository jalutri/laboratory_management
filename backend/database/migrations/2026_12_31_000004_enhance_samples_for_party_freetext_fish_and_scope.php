<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $driver = DB::getDriverName();

        // Make supplier_id nullable without requiring doctrine/dbal on Laravel 9 (MariaDB/MySQL).
        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            Schema::table('samples', function (Blueprint $table) {
                $table->dropForeign(['supplier_id']);
            });

            DB::statement('ALTER TABLE `samples` MODIFY `supplier_id` BIGINT UNSIGNED NULL');

            Schema::table('samples', function (Blueprint $table) {
                $table->foreign('supplier_id')
                    ->references('id')
                    ->on('suppliers')
                    ->nullOnDelete();
            });
        }

        Schema::table('samples', function (Blueprint $table) {
            if (! Schema::hasColumn('samples', 'fish_species_id')) {
                $table->foreignId('fish_species_id')
                    ->nullable()
                    ->after('material_type_id')
                    ->constrained('fish_species')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('samples', 'standard_scope_id')) {
                $table->foreignId('standard_scope_id')
                    ->nullable()
                    ->after('fish_species_id')
                    ->constrained('quality_standard_scopes')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('samples', 'party_type')) {
                $table->string('party_type', 20)->default('supplier')->after('supplier_id'); // supplier, buyer
            }

            if (! Schema::hasColumn('samples', 'supplier_name')) {
                $table->string('supplier_name', 150)->nullable()->after('party_type');
            }

            if (! Schema::hasColumn('samples', 'buyer_name')) {
                $table->string('buyer_name', 150)->nullable()->after('supplier_name');
            }

            if (! Schema::hasColumn('samples', 'container_number')) {
                $table->string('container_number', 80)->nullable()->after('batch_number');
            }

            if (! Schema::hasColumn('samples', 'inspection_event_type')) {
                $table->string('inspection_event_type', 30)->nullable()->after('container_number'); // INCOMING, PRODUCTION_DATE, CONTAINER
            }

            $table->index('party_type', 'samples_party_type_idx');
            $table->index('supplier_name', 'samples_supplier_name_idx');
            $table->index('buyer_name', 'samples_buyer_name_idx');
            $table->index('container_number', 'samples_container_number_idx');
        });

        // Backfill freetext supplier_name for existing samples that reference suppliers.id.
        $supplierMap = DB::table('suppliers')->pluck('name', 'id');
        DB::table('samples')
            ->whereNotNull('supplier_id')
            ->whereNull('supplier_name')
            ->select(['id', 'supplier_id'])
            ->orderBy('id')
            ->chunkById(200, function ($rows) use ($supplierMap) {
                foreach ($rows as $row) {
                    $name = $supplierMap[$row->supplier_id] ?? null;
                    if ($name !== null) {
                        DB::table('samples')
                            ->where('id', $row->id)
                            ->update([
                                'party_type' => 'supplier',
                                'supplier_name' => $name,
                            ]);
                    }
                }
            });
    }

    public function down(): void
    {
        Schema::table('samples', function (Blueprint $table) {
            if (DB::getDriverName() !== 'sqlite') {
                $table->dropForeign(['fish_species_id']);
                $table->dropForeign(['standard_scope_id']);
            }
            $table->dropIndex('samples_party_type_idx');
            $table->dropIndex('samples_supplier_name_idx');
            $table->dropIndex('samples_buyer_name_idx');
            $table->dropIndex('samples_container_number_idx');

            $table->dropColumn([
                'fish_species_id',
                'standard_scope_id',
                'party_type',
                'supplier_name',
                'buyer_name',
                'container_number',
                'inspection_event_type',
            ]);
        });

        $driver = DB::getDriverName();
        if (in_array($driver, ['mysql', 'mariadb'], true) && DB::table('samples')->whereNull('supplier_id')->doesntExist()) {
            Schema::table('samples', function (Blueprint $table) {
                $table->dropForeign(['supplier_id']);
            });

            DB::statement('ALTER TABLE `samples` MODIFY `supplier_id` BIGINT UNSIGNED NOT NULL');

            Schema::table('samples', function (Blueprint $table) {
                $table->foreign('supplier_id')
                    ->references('id')
                    ->on('suppliers')
                    ->restrictOnDelete();
            });
        }
    }
};
