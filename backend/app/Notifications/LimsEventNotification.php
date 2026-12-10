<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class LimsEventNotification extends Notification
{
    use Queueable;

    public function __construct(
        private string $eventType,
        private string $title,
        private string $message,
        private ?string $link = null,
        private array $meta = []
    ) {
    }

    public function via($notifiable): array
    {
        return ['database'];
    }

    public function toArray($notifiable): array
    {
        return [
            'event_type' => $this->eventType,
            'title' => $this->title,
            'message' => $this->message,
            'link' => $this->link,
            'meta' => $this->meta,
        ];
    }
}
