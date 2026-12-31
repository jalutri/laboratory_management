<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('testing_schedules', function (Blueprint $table) {
            $table->id();
            $table->unsignedSmallInteger('schedule_year');
            $table->date('scheduled_date');
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->foreignId('pic_user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->foreignId('standard_scope_id')->nullable()->constrained('quality_standard_scopes')->nullOnDelete();
            $table->string('lab_type', 20)->default('internal'); // internal, external
            $table->string('status', 20)->default('planned'); // planned, in_progress, completed, cancelled
            $table->unsignedSmallInteger('reminder_days_before')->default(3);
            $table->timestamp('reminded_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['schedule_year', 'scheduled_date'], 'ts_year_date_idx');
            $table->index(['pic_user_id', 'status'], 'ts_pic_status_idx');
            $table->index(['scheduled_date', 'reminded_at', 'status'], 'ts_reminder_lookup_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('testing_schedules');
    }
};
