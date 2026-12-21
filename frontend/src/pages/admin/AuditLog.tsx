import { useEffect, useState } from 'react';
import { Download, Eye, Search, ShieldAlert } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useRole } from '@/contexts/RoleContext';
import auditService from '@/services/auditService';
import { formatDateTime } from '@/utils/helpers';
import type { AuditLog as AuditLogType } from '@/types';

interface AuditLogApiItem extends AuditLogType {
  user?: string;
  timestamp?: string;
  entity?: string | null;
  recordId?: string | null;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  reason?: string | null;
}

export default function AuditLog() {
  const { hasPermission } = useRole();
  const [logs, setLogs] = useState<AuditLogApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [moduleFilter, setModuleFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogApiItem | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!hasPermission('audit.view')) return;
    setLoading(true);
    setError(null);
    auditService
      .getAll({
        module: moduleFilter === 'all' ? undefined : moduleFilter,
        search: debouncedSearch || undefined,
        page,
        perPage: 15,
      })
      .then((res) => {
        setLogs((res.data.data ?? []) as AuditLogApiItem[]);
        setTotalPages(Math.max(1, res.data.meta?.lastPage ?? 1));
        setTotalItems(res.data.meta?.total ?? 0);
      })
      .catch(() => {
        setError('Gagal memuat data audit log dari server.');
      })
      .finally(() => setLoading(false));
  }, [moduleFilter, debouncedSearch, page, hasPermission]);

  if (!hasPermission('audit.view')) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-red-500" />
        <h2 className="text-lg font-semibold">Access Denied</h2>
        <p className="text-sm text-muted-foreground">
          You do not have permission to view the Audit Trail.
        </p>
      </Card>
    );
  }

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await auditService.exportLogs({
        module: moduleFilter === 'all' ? undefined : moduleFilter,
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'audit-logs.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Gagal mengekspor audit log.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Trail & Activity Log"
        description="Immutable system-wide record of user actions and laboratory events"
        actions={
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            <Download className="mr-2 h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari user, action, deskripsi..."
                className="pl-9"
              />
            </div>

            <Select
              value={moduleFilter}
              onValueChange={(v) => {
                setModuleFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Filter by module" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modules</SelectItem>
                <SelectItem value="Samples">Samples</SelectItem>
                <SelectItem value="Testing">Testing</SelectItem>
                <SelectItem value="Approvals">Approvals</SelectItem>
                <SelectItem value="Equipment">Equipment</SelectItem>
                <SelectItem value="Reports">Reports</SelectItem>
                <SelectItem value="Users">Users</SelectItem>
                <SelectItem value="Roles">Roles</SelectItem>
                <SelectItem value="Notifications">Notifications</SelectItem>
                <SelectItem value="System">System</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading audit logs...</div>
          ) : logs.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              No audit logs found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead className="text-right">Detail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {formatDateTime(log.createdAt || log.timestamp || '')}
                    </TableCell>
                    <TableCell className="font-medium">
                      {log.userName || log.user}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={log.userRole} />
                    </TableCell>
                    <TableCell>{log.module}</TableCell>
                    <TableCell>
                      <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs">
                        {log.action}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-md text-sm">{log.description}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.ipAddress || '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                        aria-label="Lihat detail audit log"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
            <span>
              Page {page} of {totalPages} ({totalItems} records)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={Boolean(selectedLog)} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Audit Log Detail</DialogTitle>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-md border bg-slate-50 p-3">
                <div>
                  <div className="text-xs text-muted-foreground">User</div>
                  <div className="font-medium">
                    {selectedLog.userName || selectedLog.user} ({selectedLog.userRole})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Timestamp</div>
                  <div className="font-medium">
                    {formatDateTime(selectedLog.createdAt || selectedLog.timestamp || '')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Module & Action</div>
                  <div className="font-mono text-xs">
                    {selectedLog.module} / {selectedLog.action}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">IP Address</div>
                  <div className="font-mono text-xs">{selectedLog.ipAddress || '—'}</div>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-muted-foreground">Description</div>
                <p className="mt-1">{selectedLog.description}</p>
              </div>

              {selectedLog.reason && (
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Reason</div>
                  <p className="mt-1">{selectedLog.reason}</p>
                </div>
              )}

              {selectedLog.previousValue && (
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Previous Value</div>
                  <pre className="mt-1 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
                    {JSON.stringify(selectedLog.previousValue, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.newValue && (
                <div>
                  <div className="text-xs font-medium text-muted-foreground">New Value</div>
                  <pre className="mt-1 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
                    {JSON.stringify(selectedLog.newValue, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
