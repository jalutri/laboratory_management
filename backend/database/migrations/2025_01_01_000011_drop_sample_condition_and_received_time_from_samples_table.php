<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('samples', function (Blueprint $table) {
            $columnsToDrop = array_values(array_filter(
                ['received_time', 'sample_condition'],
                fn (string $col) => Schema::hasColumn('samples', $col)
            ));

            if (! empty($columnsToDrop)) {
                $table->dropColumn($columnsToDrop);
            }
        });
    }

    public function down(): void
    {
        Schema::table('samples', function (Blueprint $table) {
            if (! Schema::hasColumn('samples', 'received_time')) {
                $table->time('received_time')->nullable()->after('received_date');
            }
            if (! Schema::hasColumn('samples', 'sample_condition')) {
                $table->string('sample_condition', 100)->nullable()->after('unit');
            }
        });
    }
};
