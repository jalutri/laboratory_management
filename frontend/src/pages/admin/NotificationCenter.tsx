import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Search,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useRole } from '@/contexts/RoleContext';
import notificationService from '@/services/notificationService';
import userService from '@/services/userService';
import { formatDateTime } from '@/utils/helpers';
import type { Notification, NotificationType, User, UserRole } from '@/types';

const TYPE_STYLES: Record<NotificationType, { border: string; icon: typeof Info; color: string }> = {
  info: { border: 'border-l-blue-500', icon: Info, color: 'text-blue-600' },
  warning: { border: 'border-l-yellow-500', icon: AlertTriangle, color: 'text-yellow-600' },
  success: { border: 'border-l-green-500', icon: CheckCircle2, color: 'text-green-600' },
  error: { border: 'border-l-red-500', icon: XCircle, color: 'text-red-600' },
};

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'analyst', label: 'Analis' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'manager', label: 'QA/QC Manager' },
  { value: 'viewer', label: 'Viewer' },
];

export default function NotificationCenter() {
  const { hasPermission } = useRole();
  const canSend = hasPermission('notifications.send');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const [sendOpen, setSendOpen] = useState(false);
  const [targetType, setTargetType] = useState<'all' | 'roles' | 'users'>('all');
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notifType, setNotifType] = useState<NotificationType>('info');
  const [link, setLink] = useState('');
  const [sending, setSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await notificationService.getAll();
      setNotifications(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    if (sendOpen && canSend && usersList.length === 0) {
      setLoadingUsers(true);
      userService
        .getAll({ perPage: 100, isActive: true })
        .then((res) => {
          setUsersList(res.data.data ?? []);
        })
        .catch(() => {})
        .finally(() => setLoadingUsers(false));
    }
  }, [sendOpen, canSend, usersList.length]);

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    if (!query) return usersList;
    return usersList.filter(
      (u) =>
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.role.toLowerCase().includes(query)
    );
  }, [usersList, userSearch]);

  const handleMarkRead = async (id: string) => {
    await notificationService.markAsRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await notificationService.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const toggleRole = (role: UserRole) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const toggleUser = (userId: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const resetForm = () => {
    setTargetType('all');
    setSelectedRoles([]);
    setSelectedUserIds([]);
    setUserSearch('');
    setTitle('');
    setMessage('');
    setNotifType('info');
    setLink('');
  };

  const handleSendNotification = async () => {
    if (!title.trim() || !message.trim()) {
      setSendFeedback({ type: 'error', text: 'Judul dan pesan notifikasi wajib diisi.' });
      return;
    }
    if (targetType === 'roles' && selectedRoles.length === 0) {
      setSendFeedback({ type: 'error', text: 'Pilih minimal satu role penerima.' });
      return;
    }
    if (targetType === 'users' && selectedUserIds.length === 0) {
      setSendFeedback({ type: 'error', text: 'Pilih minimal satu pengguna penerima.' });
      return;
    }

    setSending(true);
    setSendFeedback(null);
    try {
      const result = await notificationService.send({
        target_type: targetType,
        roles: targetType === 'roles' ? selectedRoles : undefined,
        user_ids: targetType === 'users' ? selectedUserIds : undefined,
        title: title.trim(),
        message: message.trim(),
        type: notifType,
        link: link.trim() || undefined,
      });
      setSendFeedback({
        type: 'success',
        text: `Notifikasi berhasil dikirim ke ${result.recipientCount} penerima.`,
      });
      resetForm();
      await loadNotifications();
      setTimeout(() => {
        setSendOpen(false);
        setSendFeedback(null);
      }, 1200);
    } catch {
      setSendFeedback({
        type: 'error',
        text: 'Gagal mengirim notifikasi. Periksa kembali isian atau koneksi server.',
      });
    } finally {
      setSending(false);
    }
  };

  const filtered =
    tab === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center"
        description="System alerts, calibration reminders, and approval workflow updates"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canSend && (
              <Button
                onClick={() => {
                  setSendFeedback(null);
                  setSendOpen(true);
                }}
                className="bg-navy-800 hover:bg-navy-700"
              >
                <Send className="mr-2 h-4 w-4" /> Kirim Notifikasi
              </Button>
            )}
            <Button variant="outline" onClick={handleMarkAllRead}>
              <CheckCheck className="mr-2 h-4 w-4" /> Mark All Read
            </Button>
          </div>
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

      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-4 w-4 text-navy-800" />
              Kirim Notifikasi
            </DialogTitle>
            <DialogDescription>
              Kirim notifikasi ke satu pengguna, satu atau beberapa role, atau broadcast ke semua pengguna aktif.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Target Penerima</Label>
              <Select
                value={targetType}
                onValueChange={(v) => setTargetType(v as 'all' | 'roles' | 'users')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Pengguna (Broadcast)</SelectItem>
                  <SelectItem value="roles">Berdasarkan Role (1 atau beberapa)</SelectItem>
                  <SelectItem value="users">Pengguna Tertentu (1 atau beberapa)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {targetType === 'roles' && (
              <div className="space-y-2 rounded-md border p-3">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Pilih Role ({selectedRoles.length} dipilih)
                </Label>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {ROLE_OPTIONS.map((roleOpt) => (
                    <label
                      key={roleOpt.value}
                      className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      <Checkbox
                        checked={selectedRoles.includes(roleOpt.value)}
                        onCheckedChange={() => toggleRole(roleOpt.value)}
                      />
                      <span>{roleOpt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {targetType === 'users' && (
              <div className="space-y-2 rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    Pilih Pengguna ({selectedUserIds.length} dipilih)
                  </Label>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Cari nama, email, atau role..."
                    className="h-8 pl-8 text-sm"
                  />
                </div>
                <div className="max-h-40 space-y-1 overflow-y-auto pt-1">
                  {loadingUsers ? (
                    <div className="py-4 text-center text-xs text-muted-foreground">
                      Memuat daftar pengguna...
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="py-4 text-center text-xs text-muted-foreground">
                      Pengguna tidak ditemukan.
                    </div>
                  ) : (
                    filteredUsers.map((u) => {
                      const numericId = Number(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex cursor-pointer items-center justify-between rounded px-2 py-1.5 text-sm hover:bg-slate-50"
                        >
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={selectedUserIds.includes(numericId)}
                              onCheckedChange={() => toggleUser(numericId)}
                            />
                            <div>
                              <div className="font-medium leading-tight">{u.name}</div>
                              <div className="text-xs text-muted-foreground">{u.email}</div>
                            </div>
                          </div>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] capitalize text-slate-700">
                            {u.role}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="notif-title">Judul</Label>
                <Input
                  id="notif-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Jadwal Kalibrasi Mingguan"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tipe</Label>
                <Select
                  value={notifType}
                  onValueChange={(v) => setNotifType(v as NotificationType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="success">Success</SelectItem>
                    <SelectItem value="error">Error / Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notif-message">Pesan</Label>
              <Textarea
                id="notif-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tulis isi notifikasi..."
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notif-link">Link Tujuan (Opsional)</Label>
              <Input
                id="notif-link"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="Contoh: /samples atau /equipment/calibration"
              />
            </div>

            {sendFeedback && (
              <div
                className={`rounded-md border px-3 py-2 text-sm ${
                  sendFeedback.type === 'success'
                    ? 'border-green-200 bg-green-50 text-green-800'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {sendFeedback.text}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSendOpen(false)} disabled={sending}>
              Batal
            </Button>
            <Button
              onClick={handleSendNotification}
              disabled={sending}
              className="bg-navy-800 hover:bg-navy-700"
            >
              <Send className="mr-1.5 h-4 w-4" />
              {sending ? 'Mengirim...' : 'Kirim Sekarang'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
