import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getCalibrationRecords } from '@/services/mockApi';
import { formatDate } from '@/utils/helpers';
import type { CalibrationRecord } from '@/types';

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr).getTime();
  const now = new Date().getTime();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export default function CalibrationManagement() {
  const [records, setRecords] = useState<CalibrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    getCalibrationRecords()
      .then((data) => {
        const sorted = [...data].sort(
          (a, b) => new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime()
        );
        setRecords(sorted);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = records.filter(
    (r) =>
      r.equipmentName.toLowerCase().includes(search.toLowerCase()) ||
      (r.certificateNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  const overdueCount = records.filter((r) => r.status === 'overdue' || r.status === 'expired').length;
  const dueSoonCount = records.filter((r) => r.status === 'due_soon').length;
  const validCount = records.filter((r) => r.status === 'valid').length;
  const dueThisWeek = records.filter((r) => {
    const d = daysUntil(r.nextDueDate);
    return d >= 0 && d <= 7;
  }).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calibration Management"
        description="Monitor calibration schedules, certificates, and upcoming due dates"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Due This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{dueThisWeek}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Due Soon</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{dueSoonCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Overdue / Expired</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overdueCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Up to Date</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{validCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search equipment or certificate #..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading calibration schedule...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Equipment Name</TableHead>
                  <TableHead>Certificate #</TableHead>
                  <TableHead>Last Calibration</TableHead>
                  <TableHead>Next Due Date</TableHead>
                  <TableHead>Days Until Due</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => {
                  const days = daysUntil(r.nextDueDate);
                  const rowBg =
                    r.status === 'overdue' || r.status === 'expired'
                      ? 'bg-red-50/60'
                      : r.status === 'due_soon'
                        ? 'bg-yellow-50/60'
                        : '';
                  return (
                    <TableRow key={r.id} className={rowBg}>
                      <TableCell className="font-medium">
                        <Link to={`/equipment/${r.equipmentId}`} className="text-navy-700 hover:underline">
                          {r.equipmentName}
                        </Link>
                      </TableCell>
                      <TableCell>{r.certificateNumber || '—'}</TableCell>
                      <TableCell>{formatDate(r.calibrationDate)}</TableCell>
                      <TableCell>{formatDate(r.nextDueDate)}</TableCell>
                      <TableCell className={days < 0 ? 'font-semibold text-red-600' : ''}>
                        {days < 0 ? `${Math.abs(days)} days overdue` : `${days} days`}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.result} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
