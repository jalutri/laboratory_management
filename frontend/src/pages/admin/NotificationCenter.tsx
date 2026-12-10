import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, Info, XCircle } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/mockApi';
import { formatDateTime } from '@/utils/helpers';
import type { Notification, NotificationType } from '@/types';

const TYPE_STYLES: Record<NotificationType, { border: string; icon: typeof Info; color: string }> = {
  info: { border: 'border-l-blue-500', icon: Info, color: 'text-blue-600' },
  warning: { border: 'border-l-yellow-500', icon: AlertTriangle, color: 'text-yellow-600' },
  success: { border: 'border-l-green-500', icon: CheckCircle2, color: 'text-green-600' },
  error: { border: 'border-l-red-500', icon: XCircle, color: 'text-red-600' },
};

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const filtered =
    tab === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center"
        description="System alerts, calibration reminders, and approval workflow updates"
        actions={
          <Button variant="outline" onClick={handleMarkAllRead}>
            <CheckCheck className="mr-2 h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'all' | 'unread')}>
        <TabsList>
          <TabsTrigger value="all">All ({notifications.length})</TabsTrigger>
          <TabsTrigger value="unread">
            Unread ({notifications.filter((n) => !n.isRead).length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="py-10 text-center text-muted-foreground">Loading notifications...</div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">
          <Bell className="mx-auto mb-2 h-8 w-8 opacity-40" />
          No notifications to display.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const style = TYPE_STYLES[n.type];
            const Icon = style.icon;
            return (
              <Card
                key={n.id}
                className={`border-l-4 ${style.border} ${n.isRead ? 'bg-card' : 'bg-blue-50/40'}`}
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.color}`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className={`text-sm ${n.isRead ? 'font-medium' : 'font-bold'}`}>
                          {n.title}
                        </p>
                        {!n.isRead && (
                          <span className="h-2 w-2 rounded-full bg-teal-500" />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{n.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateTime(n.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {n.link && (
                      <Button variant="outline" size="sm" asChild>
                        <Link to={n.link}>View</Link>
                      </Button>
                    )}
                    {!n.isRead && (
                      <Button variant="ghost" size="sm" onClick={() => handleMarkRead(n.id)}>
                        Mark Read
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
