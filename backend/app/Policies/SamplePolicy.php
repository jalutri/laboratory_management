<?php

namespace App\Policies;

use App\Models\Sample;
use App\Models\User;

class SamplePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('samples.view');
    }

    public function view(User $user, Sample $sample): bool
    {
        return $user->hasPermission('samples.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('samples.create');
    }

    public function update(User $user, Sample $sample): bool
    {
        return $user->hasPermission('samples.edit');
    }

    public function delete(User $user, Sample $sample): bool
    {
        return $user->hasPermission('samples.delete');
    }
}
