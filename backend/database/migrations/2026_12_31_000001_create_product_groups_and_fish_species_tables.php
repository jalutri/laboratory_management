<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_groups', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name', 120);
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('fish_species', function (Blueprint $table) {
            $table->id();
            $table->foreignId('material_type_id')->constrained('material_types')->restrictOnDelete();
            $table->string('code', 40)->unique();
            $table->string('name', 120);
            $table->string('scientific_name', 150)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['material_type_id', 'is_active'], 'fish_species_material_active_idx');
        });

        Schema::table('products', function (Blueprint $table) {
            if (! Schema::hasColumn('products', 'product_group_id')) {
                $table->foreignId('product_group_id')
                    ->nullable()
                    ->after('material_type_id')
                    ->constrained('product_groups')
                    ->nullOnDelete();

                $table->index(['product_group_id', 'is_active'], 'products_group_active_idx');
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (Schema::hasColumn('products', 'product_group_id')) {
                if (DB::getDriverName() !== 'sqlite') {
                    $table->dropForeign(['product_group_id']);
                }
                $table->dropIndex('products_group_active_idx');
                $table->dropColumn('product_group_id');
            }
        });

        Schema::dropIfExists('fish_species');
        Schema::dropIfExists('product_groups');
    }
};
