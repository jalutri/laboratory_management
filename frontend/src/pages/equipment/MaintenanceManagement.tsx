import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getMaintenanceRecords } from '@/services/mockApi';
import { formatDate } from '@/utils/helpers';
import type { MaintenanceRecord } from '@/types';

export default function MaintenanceManagement() {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    setLoading(true);
    getMaintenanceRecords()
      .then(setRecords)
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    tab === 'all' ? records : records.filter((r) => r.status === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance Management"
        description="Track preventive, corrective, and emergency laboratory equipment maintenance"
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
                <TabsTrigger value="in_progress">In Progress</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading maintenance records...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Equipment Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Performed By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Cost (IDR)</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                      No maintenance records found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">
                        <Link to={`/equipment/${m.equipmentId}`} className="text-navy-700 hover:underline">
                          {m.equipmentName}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={m.maintenanceType} />
                      </TableCell>
                      <TableCell className="max-w-xs">{m.description}</TableCell>
                      <TableCell>{m.performedBy}</TableCell>
                      <TableCell>{formatDate(m.performedAt)}</TableCell>
                      <TableCell>
                        {m.cost ? `Rp ${m.cost.toLocaleString('id-ID')}` : '—'}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={m.status} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
