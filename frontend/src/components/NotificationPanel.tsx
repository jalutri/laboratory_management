import { ReactNode, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Loader2,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/mockApi';
import { cn } from '@/lib/utils';
import type { Notification, NotificationType } from '@/types';

interface NotificationPanelProps {
  children?: ReactNode;
  onUnreadCountChange?: (count: number) => void;
}

const typeStyles: Record<
  NotificationType,
  { icon: typeof Info; wrapperClass: string; iconClass: string }
> = {
  info: {
    icon: Info,
    wrapperClass: 'bg-blue-50',
    iconClass: 'text-blue-600',
  },
  warning: {
    icon: AlertTriangle,
    wrapperClass: 'bg-amber-50',
    iconClass: 'text-amber-600',
  },
  success: {
    icon: CheckCircle2,
    wrapperClass: 'bg-emerald-50',
    iconClass: 'text-emerald-600',
  },
  error: {
    icon: AlertCircle,
    wrapperClass: 'bg-red-50',
    iconClass: 'text-red-600',
  },
};

function formatRelativeTime(dateString: string): string {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
}

export function NotificationPanel({
  children,
  onUnreadCountChange,
}: NotificationPanelProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNotifications();
      const sorted = [...data].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setNotifications(sorted);
      onUnreadCountChange?.(sorted.filter((n) => !n.isRead).length);
    } catch {
      // Fail gracefully in UI
    } finally {
      setLoading(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    if (open) {
      loadNotifications();
    }
  }, [open, loadNotifications]);

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onUnreadCountChange?.(0);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      try {
        await markNotificationRead(notification.id);
        setNotifications((prev) => {
          const updated = prev.map((n) =>
            n.id === notification.id ? { ...n, isRead: true } : n
          );
          onUnreadCountChange?.(updated.filter((n) => !n.isRead).length);
          return updated;
        });
      } catch {
        // Ignore error on optimistic mark read
      }
    }

    if (notification.link) {
      setOpen(false);
      navigate(notification.link);
    }
  };

  const handleViewAll = () => {
    setOpen(false);
    navigate('/admin/notifications');
  };

  const recentNotifications = notifications.slice(0, 5);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {children ?? (
          <Button variant="ghost" size="icon" aria-label="Notifications">
            <Bell className="h-5 w-5 text-gray-600" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 sm:w-96 p-0 shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-medium bg-teal-50 text-teal-700">
                {unreadCount} new
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={markingAll || unreadCount === 0}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
        </div>

        {/* Body */}
        <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2 text-teal-600" />
              <span className="text-sm">Loading notifications...</span>
            </div>
          ) : recentNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <Bell className="w-8 h-8 text-gray-300 mb-2" />
              <p className="text-sm font-medium text-gray-700">No notifications</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                You are all caught up.
              </p>
            </div>
          ) : (
            recentNotifications.map((notification) => {
              const style = typeStyles[notification.type] || typeStyles.info;
              const TypeIcon = style.icon;

              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => handleNotificationClick(notification)}
                  className={cn(
                    'w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors',
                    !notification.isRead && 'bg-teal-50/30'
                  )}
                >
                  <div
                    className={cn(
                      'mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                      style.wrapperClass
                    )}
                  >
                    <TypeIcon className={cn('w-4 h-4', style.iconClass)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          'text-sm text-gray-900 truncate',
                          !notification.isRead ? 'font-semibold' : 'font-medium'
                        )}
                      >
                        {notification.title}
                      </p>
                      {!notification.isRead && (
                        <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0 mt-1.5" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {notification.message}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">
                      {formatRelativeTime(notification.createdAt)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/60">
          <button
            type="button"
            onClick={handleViewAll}
            className="w-full text-center text-xs font-medium text-navy-700 hover:text-teal-600 transition-colors py-1"
          >
            View all notifications
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default NotificationPanel;
