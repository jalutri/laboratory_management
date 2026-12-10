<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('role_id')->nullable()->after('id')->constrained('roles')->nullOnDelete();
            $table->string('employee_code', 30)->nullable()->unique()->after('email');
            $table->string('department', 80)->default('Laboratory')->after('employee_code');
            $table->boolean('is_active')->default(true)->after('department');
            $table->index(['role_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['role_id']);
            $table->dropIndex(['role_id', 'is_active']);
            $table->dropColumn(['role_id', 'employee_code', 'department', 'is_active']);
        });
    }
};
