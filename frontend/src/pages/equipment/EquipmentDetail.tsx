import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Wrench, Activity } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import equipmentService, {
  type EquipmentUsageLog,
} from '@/services/equipmentService';
import { formatDate } from '@/utils/helpers';
import type { CalibrationRecord, Equipment, MaintenanceRecord } from '@/types';

export default function EquipmentDetail() {
  const { id } = useParams<{ id: string }>();
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [calibrations, setCalibrations] = useState<CalibrationRecord[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([]);
  const [usageLogs, setUsageLogs] = useState<EquipmentUsageLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      equipmentService.getById(id),
      equipmentService.getCalibrations(id),
      equipmentService.getMaintenance(id),
      equipmentService.getUsageHistory(id).catch(() => []),
    ])
      .then(([eq, cal, maint, usage]) => {
        setEquipment(eq);
        setCalibrations(cal);
        setMaintenance(maint);
        setUsageLogs(usage);
      })
      .catch(() => setEquipment(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Loading equipment details...</div>;
  }

  if (!equipment) {
    return (
      <div className="space-y-4">
        <PageHeader title="Equipment Not Found" />
        <Button variant="outline" asChild>
          <Link to="/equipment">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Inventory
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${equipment.name} (${equipment.equipmentCode})`}
        description={`${equipment.manufacturer} — ${equipment.model}`}
        actions={
          <Button variant="outline" asChild>
            <Link to="/equipment">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Inventory
            </Link>
          </Button>
        }
      />

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="calibration">Calibration History ({calibrations.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance History ({maintenance.length})</TabsTrigger>
          <TabsTrigger value="usage">Usage Log</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Equipment Specifications & Status</CardTitle>
              <div className="flex items-center gap-2">
                <StatusBadge status={equipment.status} />
                <StatusBadge status={equipment.calibrationStatus} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Equipment Code</span>
                    <span className="font-medium">{equipment.equipmentCode}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{equipment.name}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Category</span>
                    <span className="font-medium">{equipment.category}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Manufacturer</span>
                    <span className="font-medium">{equipment.manufacturer}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Model</span>
                    <span className="font-medium">{equipment.model}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Serial Number</span>
                    <span className="font-medium">{equipment.serialNumber}</span>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Location</span>
                    <span className="font-medium">{equipment.location}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Last Calibration</span>
                    <span className="font-medium">
                      {equipment.lastCalibrationDate ? formatDate(equipment.lastCalibrationDate) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Next Calibration Due</span>
                    <span className="font-medium">
                      {equipment.nextCalibrationDate ? formatDate(equipment.nextCalibrationDate) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Purchase Date</span>
                    <span className="font-medium">{formatDate(equipment.purchaseDate)}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Warranty Expiry</span>
                    <span className="font-medium">
                      {equipment.warrantyExpiry ? formatDate(equipment.warrantyExpiry) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Notes</span>
                    <span className="font-medium">{equipment.notes || '—'}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calibration" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-teal-600" />
                Calibration Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              {calibrations.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No calibration records found for this equipment.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Calibration Date</TableHead>
                      <TableHead>Certificate #</TableHead>
                      <TableHead>Performed By</TableHead>
                      <TableHead>Next Due Date</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {calibrations.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>{formatDate(c.calibrationDate)}</TableCell>
                        <TableCell className="font-medium">{c.certificateNumber || '—'}</TableCell>
                        <TableCell>{c.performedBy}</TableCell>
                        <TableCell>{formatDate(c.nextDueDate)}</TableCell>
                        <TableCell>
                          <StatusBadge status={c.result} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={c.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground">{c.notes || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-navy-600" />
                Maintenance Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              {maintenance.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No maintenance records found for this equipment.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Performed By</TableHead>
                      <TableHead>Cost (IDR)</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {maintenance.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>{formatDate(m.performedAt)}</TableCell>
                        <TableCell>
                          <StatusBadge status={m.maintenanceType} />
                        </TableCell>
                        <TableCell>{m.description}</TableCell>
                        <TableCell>{m.performedBy}</TableCell>
                        <TableCell>{m.cost ? `Rp ${m.cost.toLocaleString('id-ID')}` : '—'}</TableCell>
                        <TableCell>
                          <StatusBadge status={m.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usage" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-teal-600" />
                Recent Usage History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {usageLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No usage history recorded.</p>
              ) : (
                <div className="space-y-4">
                  {usageLogs.map((u) => (
                    <div key={u.id} className="flex items-start justify-between border-b pb-3 last:border-0">
                      <div>
                        <p className="font-medium text-sm">{u.purpose}</p>
                        <p className="text-xs text-muted-foreground">
                          Analyst: {u.analyst} • Sample: {u.sampleCode}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">{formatDate(u.date)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
