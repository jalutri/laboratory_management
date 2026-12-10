<?php

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use App\Notifications\LimsEventNotification;
use Illuminate\Support\Collection;

class NotificationService
{
    public function notifyUser(
        User $user,
        string $eventType,
        string $title,
        string $message,
        ?string $link = null,
        array $meta = []
    ): void {
        $user->notify(new LimsEventNotification($eventType, $title, $message, $link, $meta));
    }

    public function notifyRole(
        string $roleName,
        string $eventType,
        string $title,
        string $message,
        ?string $link = null,
        array $meta = []
    ): void {
        /** @var Collection<int, User> $users */
        $users = User::whereHas('role', fn ($q) => $q->where('name', $roleName))
            ->where('is_active', true)
            ->get();

        foreach ($users as $user) {
            $this->notifyUser($user, $eventType, $title, $message, $link, $meta);
        }
    }
}
