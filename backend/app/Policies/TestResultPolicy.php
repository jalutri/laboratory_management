<?php

namespace App\Policies;

use App\Models\Role;
use App\Models\TestResult;
use App\Models\User;

class TestResultPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('testing.view');
    }

    public function view(User $user, TestResult $testResult): bool
    {
        return $user->hasPermission('testing.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('testing.create');
    }

    /**
     * Never allow silently overwriting approved results.
     */
    public function update(User $user, TestResult $testResult): bool
    {
        if ($testResult->status === TestResult::STATUS_APPROVED) {
            return false;
        }

        if (! $user->hasPermission('testing.edit')) {
            return false;
        }

        return in_array($testResult->status, [
            TestResult::STATUS_DRAFT,
            TestResult::STATUS_RETURNED_BY_SUPERVISOR,
            TestResult::STATUS_RETURNED_BY_MANAGER,
            TestResult::STATUS_RETEST_REQUIRED,
        ], true);
    }

    public function submit(User $user, TestResult $testResult): bool
    {
        if (! $user->hasPermission('testing.create')) {
            return false;
        }

        return in_array($testResult->status, [
            TestResult::STATUS_DRAFT,
            TestResult::STATUS_RETURNED_BY_SUPERVISOR,
            TestResult::STATUS_RETURNED_BY_MANAGER,
        ], true) && ((int) $testResult->analyst_id === (int) $user->id || $user->hasRole(Role::SUPERVISOR));
    }

    /**
     * Laboratory Supervisors can verify submitted results.
     * Analysts and System Administrators cannot verify.
     */
    public function verify(User $user, TestResult $testResult): bool
    {
        if (! $user->hasRole(Role::SUPERVISOR) || ! $user->hasPermission('testing.verify')) {
            return false;
        }

        if ((int) $testResult->analyst_id === (int) $user->id) {
            return false;
        }

        return $testResult->status === TestResult::STATUS_PENDING_SUPERVISOR;
    }

    /**
     * Supervisors can return results pending supervisor review;
     * QA/QC Managers can return results pending manager approval.
     * System Administrators do not have approval/return authority.
     */
    public function returnResult(User $user, TestResult $testResult): bool
    {
        if ((int) $testResult->analyst_id === (int) $user->id) {
            return false;
        }

        if ($user->hasRole(Role::SUPERVISOR) && $user->hasPermission('approvals.verify')) {
            return $testResult->status === TestResult::STATUS_PENDING_SUPERVISOR;
        }

        if ($user->hasRole(Role::MANAGER) && $user->hasPermission('approvals.approve')) {
            return $testResult->status === TestResult::STATUS_PENDING_MANAGER;
        }

        return false;
    }

    /**
     * Only QA/QC Managers can approve results.
     * Analysts cannot approve their own results, and System Administrators
     * must not automatically receive authority to approve test results.
     */
    public function approve(User $user, TestResult $testResult): bool
    {
        if (! $user->hasRole(Role::MANAGER) || ! $user->hasPermission('approvals.approve')) {
            return false;
        }

        if ((int) $testResult->analyst_id === (int) $user->id) {
            return false;
        }

        return $testResult->status === TestResult::STATUS_PENDING_MANAGER;
    }

    /**
     * QA/QC Managers can request retesting on results pending manager approval.
     */
    public function requestRetest(User $user, TestResult $testResult): bool
    {
        if (! $user->hasRole(Role::MANAGER) || ! $user->hasPermission('approvals.approve')) {
            return false;
        }

        if ((int) $testResult->analyst_id === (int) $user->id) {
            return false;
        }

        return in_array($testResult->status, [
            TestResult::STATUS_PENDING_MANAGER,
            TestResult::STATUS_PENDING_SUPERVISOR,
        ], true);
    }
}
