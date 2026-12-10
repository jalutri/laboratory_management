<?php

namespace App\Services;

use App\Models\ResultApproval;
use App\Models\ResultRevision;
use App\Models\Role;
use App\Models\TestResult;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ApprovalService
{
    public function __construct(
        private AuditLogService $auditLogService,
        private NotificationService $notificationService
    ) {
    }

    public function submit(TestResult $result, User $actor, ?string $comment = null): TestResult
    {
        return DB::transaction(function () use ($result, $actor, $comment) {
            $allowedFrom = [
                TestResult::STATUS_DRAFT,
                TestResult::STATUS_RETURNED_BY_SUPERVISOR,
                TestResult::STATUS_RETURNED_BY_MANAGER,
            ];
            if (! in_array($result->status, $allowedFrom, true)) {
                throw ValidationException::withMessages([
                    'status' => ["Cannot submit result from status '{$result->status}'."],
                ]);
            }

            $from = $result->status;
            $to = TestResult::STATUS_PENDING_SUPERVISOR;
            $result->update(['status' => $to]);
            $result->sample()->update(['status' => 'pending_review']);

            ResultRevision::create([
                'test_result_id' => $result->id,
                'revised_by' => $actor->id,
                'previous_numeric_value' => $result->numeric_value,
                'previous_text_value' => $result->text_value,
                'previous_status' => $from,
                'new_numeric_value' => $result->numeric_value,
                'new_text_value' => $result->text_value,
                'new_status' => $to,
                'reason' => $comment ?? 'Submitted for supervisor review',
                'revised_at' => now(),
            ]);

            $this->notificationService->notifyRole(
                Role::SUPERVISOR,
                'result_submitted',
                'Test Result Submitted for Verification',
                "Test result #{$result->id} for sample {$result->sample->sample_code} is awaiting supervisor verification.",
                "/approvals/{$result->id}"
            );

            $this->auditLogService->record(
                $actor,
                'Approvals',
                'submit_result',
                "Submitted test result #{$result->id} for supervisor review.",
                $result,
                ['status' => $from],
                ['status' => $to],
                $comment
            );

            return $result->fresh(['approvals.reviewer', 'revisions']);
        });
    }

    public function verify(TestResult $result, User $supervisor, ?string $comment = null): TestResult
    {
        return DB::transaction(function () use ($result, $supervisor, $comment) {
            if ($result->status !== TestResult::STATUS_PENDING_SUPERVISOR) {
                throw ValidationException::withMessages([
                    'status' => ['Only results pending supervisor review can be verified.'],
                ]);
            }

            $from = $result->status;
            $to = TestResult::STATUS_PENDING_MANAGER;
            $result->update(['status' => $to]);

            ResultApproval::create([
                'test_result_id' => $result->id,
                'reviewer_id' => $supervisor->id,
                'reviewer_role' => $supervisor->role?->name ?? Role::SUPERVISOR,
                'stage' => 'supervisor_verification',
                'action' => 'verify',
                'from_status' => $from,
                'to_status' => $to,
                'comment' => $comment,
                'reviewed_at' => now(),
            ]);

            $this->notificationService->notifyRole(
                Role::MANAGER,
                'pending_approval',
                'Test Result Pending QA/QC Approval',
                "Verified result #{$result->id} for sample {$result->sample->sample_code} requires QA/QC Manager approval.",
                "/approvals/{$result->id}"
            );

            $this->auditLogService->record(
                $supervisor,
                'Approvals',
                'verify_result',
                "Verified test result #{$result->id}.",
                $result,
                ['status' => $from],
                ['status' => $to],
                $comment
            );

            return $result->fresh(['approvals.reviewer', 'revisions']);
        });
    }

    public function returnResult(TestResult $result, User $reviewer, string $comment): TestResult
    {
        return DB::transaction(function () use ($result, $reviewer, $comment) {
            $isSupervisor = $reviewer->hasRole(Role::SUPERVISOR);
            $isManager = $reviewer->hasRole(Role::MANAGER);

            if ($isSupervisor && $result->status !== TestResult::STATUS_PENDING_SUPERVISOR) {
                throw ValidationException::withMessages([
                    'status' => ['Supervisor can only return results pending supervisor review.'],
                ]);
            }

            if ($isManager && $result->status !== TestResult::STATUS_PENDING_MANAGER) {
                throw ValidationException::withMessages([
                    'status' => ['QA/QC Manager can only return results pending manager approval.'],
                ]);
            }

            $from = $result->status;
            $to = $isManager
                ? TestResult::STATUS_RETURNED_BY_MANAGER
                : TestResult::STATUS_RETURNED_BY_SUPERVISOR;
            $stage = $isManager ? 'manager_approval' : 'supervisor_verification';

            $result->update(['status' => $to]);

            ResultApproval::create([
                'test_result_id' => $result->id,
                'reviewer_id' => $reviewer->id,
                'reviewer_role' => $reviewer->role?->name ?? 'reviewer',
                'stage' => $stage,
                'action' => 'return',
                'from_status' => $from,
                'to_status' => $to,
                'comment' => $comment,
                'reviewed_at' => now(),
            ]);

            if ($result->analyst) {
                $this->notificationService->notifyUser(
                    $result->analyst,
                    'result_returned',
                    'Test Result Returned',
                    "Test result #{$result->id} for sample {$result->sample->sample_code} was returned: {$comment}",
                    "/testing/{$result->id}"
                );
            }

            $this->auditLogService->record(
                $reviewer,
                'Approvals',
                'return_result',
                "Returned test result #{$result->id}.",
                $result,
                ['status' => $from],
                ['status' => $to],
                $comment
            );

            return $result->fresh(['approvals.reviewer', 'revisions']);
        });
    }

    public function approve(TestResult $result, User $manager, ?string $comment = null): TestResult
    {
        return DB::transaction(function () use ($result, $manager, $comment) {
            if ($result->status !== TestResult::STATUS_PENDING_MANAGER) {
                throw ValidationException::withMessages([
                    'status' => ['Only results pending QA/QC Manager approval can be approved.'],
                ]);
            }

            $from = $result->status;
            $to = TestResult::STATUS_APPROVED;
            $result->update(['status' => $to]);
            $result->testRequestParameter()->update(['status' => 'completed']);

            ResultApproval::create([
                'test_result_id' => $result->id,
                'reviewer_id' => $manager->id,
                'reviewer_role' => $manager->role?->name ?? Role::MANAGER,
                'stage' => 'manager_approval',
                'action' => 'approve',
                'from_status' => $from,
                'to_status' => $to,
                'comment' => $comment,
                'reviewed_at' => now(),
            ]);

            // Note: An approved result outside specification does NOT automatically trigger final product disposition.
            $this->auditLogService->record(
                $manager,
                'Approvals',
                'approve_result',
                "Approved test result #{$result->id} (evaluation: {$result->evaluation}).",
                $result,
                ['status' => $from],
                ['status' => $to],
                $comment
            );

            return $result->fresh(['approvals.reviewer', 'revisions']);
        });
    }

    public function requestRetest(TestResult $result, User $manager, string $comment): TestResult
    {
        return DB::transaction(function () use ($result, $manager, $comment) {
            $from = $result->status;
            $to = TestResult::STATUS_RETEST_REQUIRED;
            $result->update(['status' => $to]);
            $result->testRequestParameter()->update(['status' => 'retest']);
            $result->sample()->update(['status' => 'retesting']);

            ResultApproval::create([
                'test_result_id' => $result->id,
                'reviewer_id' => $manager->id,
                'reviewer_role' => $manager->role?->name ?? Role::MANAGER,
                'stage' => 'manager_approval',
                'action' => 'request_retest',
                'from_status' => $from,
                'to_status' => $to,
                'comment' => $comment,
                'reviewed_at' => now(),
            ]);

            if ($result->analyst) {
                $this->notificationService->notifyUser(
                    $result->analyst,
                    'retest_requested',
                    'Retest Required',
                    "Retest requested for sample {$result->sample->sample_code} ({$result->testParameter->name}): {$comment}",
                    "/testing/{$result->id}"
                );
            }

            $this->auditLogService->record(
                $manager,
                'Approvals',
                'request_retest',
                "Requested retest for test result #{$result->id}.",
                $result,
                ['status' => $from],
                ['status' => $to],
                $comment
            );

            return $result->fresh(['approvals.reviewer', 'revisions']);
        });
    }
}
