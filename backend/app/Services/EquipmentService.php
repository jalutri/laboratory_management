<?php

namespace App\Services;

use App\Models\CalibrationRecord;
use App\Models\CalibrationSchedule;
use App\Models\Equipment;
use App\Models\MaintenanceRecord;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class EquipmentService
{
    public function __construct(
        private AuditLogService $auditLogService,
        private NotificationService $notificationService
    ) {
    }

    public function registerEquipment(array $data, User $actor): Equipment
    {
        return DB::transaction(function () use ($data, $actor) {
            $seq = Equipment::count() + 1;
            $code = $data['equipment_code'] ?? sprintf('EQP-%03d', $seq);
            while (Equipment::where('equipment_code', $code)->exists()) {
                $seq++;
                $code = sprintf('EQP-%03d', $seq);
            }

            $equipment = Equipment::create(array_merge($data, [
                'equipment_code' => $code,
                'status' => $data['status'] ?? 'available',
                'calibration_status' => $data['calibration_status'] ?? 'valid',
            ]));

            $this->auditLogService->record(
                $actor,
                'Equipment',
                'register_equipment',
                "Registered equipment {$equipment->equipment_code} ({$equipment->name}).",
                $equipment,
                null,
                $equipment->toArray()
            );

            return $equipment->load(['category', 'responsiblePerson']);
        });
    }

    public function recordCalibration(array $data, User $actor): CalibrationRecord
    {
        return DB::transaction(function () use ($data, $actor) {
            $equipment = Equipment::findOrFail($data['equipment_id']);

            $today = now()->toDateString();
            $soonThreshold = now()->addDays(14)->toDateString();
            $nextDueDate = $data['next_due_date'];

            if ($data['result'] === 'fail') {
                $equipmentCalStatus = 'out_of_tolerance';
                $recordStatus = 'expired';
            } elseif ($nextDueDate < $today) {
                $equipmentCalStatus = 'overdue';
                $recordStatus = 'overdue';
            } elseif ($nextDueDate <= $soonThreshold) {
                $equipmentCalStatus = 'due_soon';
                $recordStatus = 'due_soon';
            } else {
                $equipmentCalStatus = 'valid';
                $recordStatus = 'valid';
            }

            $record = CalibrationRecord::create([
                'equipment_id' => $equipment->id,
                'calibration_schedule_id' => $data['calibration_schedule_id'] ?? null,
                'calibration_date' => $data['calibration_date'],
                'next_due_date' => $nextDueDate,
                'performed_by' => $data['performed_by'],
                'certificate_number' => $data['certificate_number'] ?? null,
                'result' => $data['result'],
                'status' => $recordStatus,
                'notes' => $data['notes'] ?? null,
                'recorded_by' => $actor->id,
            ]);

            $equipment->update([
                'last_calibration_date' => $data['calibration_date'],
                'next_calibration_date' => $nextDueDate,
                'calibration_status' => $equipmentCalStatus,
            ]);

            if (! empty($data['calibration_schedule_id'])) {
                CalibrationSchedule::where('id', $data['calibration_schedule_id'])
                    ->update(['status' => 'completed']);
            }

            $this->auditLogService->record(
                $actor,
                'Equipment',
                'record_calibration',
                "Recorded calibration for {$equipment->equipment_code} (Result: {$data['result']}).",
                $record,
                null,
                $record->toArray()
            );

            if ($equipmentCalStatus === 'out_of_tolerance') {
                $this->notificationService->notifyRole(
                    Role::SUPERVISOR,
                    'calibration_failed',
                    'Equipment Calibration Failed',
                    "{$equipment->equipment_code} ({$equipment->name}) failed calibration and is out of tolerance.",
                    "/equipment/{$equipment->id}"
                );
            } elseif ($equipmentCalStatus === 'due_soon' || $equipmentCalStatus === 'overdue') {
                $isOverdue = $equipmentCalStatus === 'overdue';
                $this->notificationService->notifyRole(
                    Role::SUPERVISOR,
                    $isOverdue ? 'calibration_overdue' : 'calibration_due_soon',
                    $isOverdue ? 'Overdue Equipment Calibration' : 'Equipment Calibration Due Soon',
                    "{$equipment->equipment_code} ({$equipment->name}) calibration is " . ($isOverdue ? 'overdue' : 'due soon') . " ({$nextDueDate}).",
                    "/equipment/{$equipment->id}"
                );
            }

            return $record->load(['equipment', 'recorder']);
        });
    }

    public function recordMaintenance(array $data, User $actor): MaintenanceRecord
    {
        return DB::transaction(function () use ($data, $actor) {
            $equipment = Equipment::findOrFail($data['equipment_id']);

            $record = MaintenanceRecord::create(array_merge($data, [
                'recorded_by' => $actor->id,
            ]));

            if ($record->status === 'in_progress') {
                $equipment->update(['status' => 'under_maintenance']);
            } elseif ($record->status === 'completed' && $equipment->status === 'under_maintenance') {
                $equipment->update(['status' => 'available']);
            }

            $this->auditLogService->record(
                $actor,
                'Equipment',
                'record_maintenance',
                "Recorded {$record->maintenance_type} maintenance for {$equipment->equipment_code}.",
                $record
            );

            return $record->load(['equipment', 'recorder']);
        });
    }

    public function dispatchCalibrationReminders(): int
    {
        $soonThreshold = now()->addDays(14)->toDateString();
        $today = now()->toDateString();
        $sent = 0;

        $dueEquipment = Equipment::whereNotNull('next_calibration_date')
            ->where('next_calibration_date', '<=', $soonThreshold)
            ->get();

        foreach ($dueEquipment as $eq) {
            $isOverdue = $eq->next_calibration_date->toDateString() < $today;
            $eventType = $isOverdue ? 'calibration_overdue' : 'calibration_due_soon';
            $eq->update(['calibration_status' => $isOverdue ? 'overdue' : 'due_soon']);

            $this->notificationService->notifyRole(
                Role::SUPERVISOR,
                $eventType,
                $isOverdue ? 'Overdue Equipment Calibration' : 'Equipment Calibration Due Soon',
                "{$eq->equipment_code} ({$eq->name}) calibration is " . ($isOverdue ? 'overdue' : 'due soon') . " ({$eq->next_calibration_date->toDateString()}).",
                "/equipment/{$eq->id}"
            );
            $sent++;
        }

        return $sent;
    }
}
