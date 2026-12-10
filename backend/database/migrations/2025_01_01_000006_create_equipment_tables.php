<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('equipment', function (Blueprint $table) {
            $table->id();
            $table->string('equipment_code', 40)->unique();
            $table->foreignId('equipment_category_id')->constrained('equipment_categories')->restrictOnDelete();
            $table->string('name', 150);
            $table->string('manufacturer', 100);
            $table->string('model', 100);
            $table->string('serial_number', 100)->unique();
            $table->string('location', 120);
            $table->string('status', 40)
                ->default('available')
                ->index();
            $table->string('calibration_status', 40)
                ->default('valid')
                ->index();
            $table->date('last_calibration_date')->nullable();
            $table->date('next_calibration_date')->nullable()->index();
            $table->date('purchase_date');
            $table->date('warranty_expiry')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('calibration_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment')->cascadeOnDelete();
            $table->unsignedInteger('frequency_days')->default(365);
            $table->date('next_due_date')->index();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('status', ['scheduled', 'due_soon', 'overdue', 'completed'])->default('scheduled')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('calibration_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment')->cascadeOnDelete();
            $table->foreignId('calibration_schedule_id')->nullable()->constrained('calibration_schedules')->nullOnDelete();
            $table->date('calibration_date');
            $table->date('next_due_date');
            $table->string('performed_by', 120);
            $table->string('certificate_number', 80)->nullable();
            $table->enum('result', ['pass', 'fail', 'conditional'])->default('pass');
            $table->enum('status', ['valid', 'due_soon', 'overdue', 'expired'])->default('valid');
            $table->text('notes')->nullable();
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->index(['equipment_id', 'calibration_date']);
        });

        Schema::create('maintenance_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment')->cascadeOnDelete();
            $table->enum('maintenance_type', ['preventive', 'corrective', 'emergency'])->default('preventive');
            $table->text('description');
            $table->string('performed_by', 120);
            $table->date('scheduled_date')->nullable();
            $table->date('performed_at')->nullable();
            $table->decimal('cost', 12, 2)->nullable();
            $table->enum('status', ['scheduled', 'in_progress', 'completed'])->default('scheduled')->index();
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->index(['equipment_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenance_records');
        Schema::dropIfExists('calibration_records');
        Schema::dropIfExists('calibration_schedules');
        Schema::dropIfExists('equipment');
    }
};
