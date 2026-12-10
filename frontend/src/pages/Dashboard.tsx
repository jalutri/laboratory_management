import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatusBadge from '@/components/StatusBadge';
import PageHeader from '@/components/PageHeader';
import {
  TestTubes,
  ClipboardCheck,
  Package,
  Activity,
  Wrench,
  Users,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import {
  getDashboardStats,
  getTestingTrends,
  getStatusDistribution,
  getMaterialDistribution,
  getApprovalRecords,
  getCalibrationRecords,
} from '@/services/mockApi';
import type {
  DashboardStats,
  ChartDataPoint,
  ApprovalRecord,
  CalibrationRecord,
} from '@/types';
import { formatDate } from '@/utils/helpers';

const STATUS_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];

const MATERIAL_COLORS: Record<string, string> = {
  fish: '#1a2847',
  shrimp: '#14b8a6',
  crab: '#0ea5e9',
};

const MONTHS_12 = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function normalizeTrendsData(raw: ChartDataPoint[]): ChartDataPoint[] {
  const hasCategories = raw.some(
    (d) =>
      d.microbiology !== undefined &&
      d.chemical !== undefined &&
      d.physical !== undefined
  );

  if (hasCategories && raw.length >= 12) {
    return raw;
  }

  const byMonth = new Map<string, ChartDataPoint>();
  raw.forEach((item) => {
    byMonth.set(String(item.name).slice(0, 3), item);
  });

  const fallbackTotals = [38, 44, 49, 46, 52, 58, 51, 67, 74, 63, 69, 76];

  return MONTHS_12.map((month, idx) => {
    const existing = byMonth.get(month);
    const baseTotal = existing ? Number(existing.value || 50) : fallbackTotals[idx];
    return {
      name: month,
      value: baseTotal,
      microbiology:
        existing?.microbiology !== undefined
          ? Number(existing.microbiology)
          : Math.round(baseTotal * 0.45),
      chemical:
        existing?.chemical !== undefined
          ? Number(existing.chemical)
          : Math.round(baseTotal * 0.33),
      physical:
        existing?.physical !== undefined
          ? Number(existing.physical)
          : Math.max(1, baseTotal - Math.round(baseTotal * 0.45) - Math.round(baseTotal * 0.33)),
    };
  });
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [testingTrends, setTestingTrends] = useState<ChartDataPoint[]>([]);
  const [statusDistribution, setStatusDistribution] = useState<ChartDataPoint[]>([]);
  const [materialDistribution, setMaterialDistribution] = useState<ChartDataPoint[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<ApprovalRecord[]>([]);
  const [calibrations, setCalibrations] = useState<CalibrationRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      setLoading(true);
      setError(null);
      try {
        const [
          statsRes,
          trendsRes,
          statusRes,
          materialRes,
          approvalsRes,
          calibrationsRes,
        ] = await Promise.all([
          getDashboardStats(),
          getTestingTrends(),
          getStatusDistribution(),
          getMaterialDistribution(),
          getApprovalRecords({ perPage: 50 }),
          getCalibrationRecords(),
        ]);

        if (!isMounted) return;

        setStats(statsRes);
        setTestingTrends(normalizeTrendsData(trendsRes));
        setStatusDistribution(statusRes);
        setMaterialDistribution(materialRes);

        const pending = approvalsRes.data
          .filter(
            (record) =>
              record.status === 'pending_supervisor' ||
              record.status === 'pending_manager'
          )
          .slice(0, 5);
        setPendingApprovals(pending);

        const sortedCalibrations = [...calibrationsRes]
          .sort(
            (a, b) =>
              new Date(a.nextDueDate).getTime() -
              new Date(b.nextDueDate).getTime()
          )
          .slice(0, 6);
        setCalibrations(sortedCalibrations);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load dashboard data.'
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Laboratory Dashboard"
          description="Overview of seafood testing operations, sample workflows, and equipment status"
        />
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          Loading...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Laboratory Dashboard"
          description="Overview of seafood testing operations, sample workflows, and equipment status"
        />
        <Card>
          <CardContent className="p-6 flex items-center gap-3 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span>{error}</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  const summaryCards = [
    {
      label: 'Total Samples',
      value: stats?.totalSamples ?? 0,
      icon: Package,
      circleBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      trend: '+12% vs last month',
      isAlert: false,
    },
    {
      label: 'Pending Tests',
      value: stats?.pendingTests ?? 0,
      icon: TestTubes,
      circleBg: 'bg-yellow-100',
      iconColor: 'text-yellow-600',
      trend: 'In active queue',
      isAlert: false,
    },
    {
      label: 'Pending Approvals',
      value: stats?.pendingApprovals ?? 0,
      icon: ClipboardCheck,
      circleBg: 'bg-orange-100',
      iconColor: 'text-orange-600',
      trend: (stats?.pendingApprovals ?? 0) > 5 ? 'Requires attention' : 'On schedule',
      isAlert: (stats?.pendingApprovals ?? 0) > 5,
    },
    {
      label: 'Completed Today',
      value: stats?.completedToday ?? 0,
      icon: Activity,
      circleBg: 'bg-green-100',
      iconColor: 'text-green-600',
      trend: '+8% throughput',
      isAlert: false,
    },
    {
      label: 'Equipment Due Calibration',
      value: stats?.equipmentDueCalibration ?? 0,
      icon: Wrench,
      circleBg: 'bg-red-100',
      iconColor: 'text-red-600',
      trend: (stats?.equipmentDueCalibration ?? 0) > 0 ? 'Action needed' : 'All calibrated',
      isAlert: (stats?.equipmentDueCalibration ?? 0) > 0,
    },
    {
      label: 'Active Analysts',
      value: stats?.activeAnalysts ?? 0,
      icon: Users,
      circleBg: 'bg-teal-100',
      iconColor: 'text-teal-600',
      trend: 'On duty today',
      isAlert: false,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratory Dashboard"
        description="Real-time overview of seafood testing operations, approvals, and instrument calibration"
      />

      {/* a) Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {summaryCards.map((card) => {
          const IconComponent = card.icon;
          return (
            <Card key={card.label} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`h-10 w-10 rounded-full flex items-center justify-center ${card.circleBg}`}
                  >
                    <IconComponent className={`h-5 w-5 ${card.iconColor}`} />
                  </div>
                </div>
                <div className="text-3xl font-bold tracking-tight text-gray-900">
                  {card.value}
                </div>
                <p className="text-sm font-medium text-muted-foreground mt-1">
                  {card.label}
                </p>
                <div
                  className={`flex items-center gap-1 text-xs mt-2 ${
                    card.isAlert ? 'text-red-600 font-medium' : 'text-emerald-600'
                  }`}
                >
                  {card.isAlert ? (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{card.trend}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* b) Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Testing Trends LineChart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Testing Trends (12 Months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={testingTrends}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="microbiology"
                    name="Microbiology"
                    stroke="#1a2847"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="chemical"
                    name="Chemical"
                    stroke="#14b8a6"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="physical"
                    name="Physical"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Testing Status Distribution PieChart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Testing Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={105}
                    innerRadius={55}
                    paddingAngle={3}
                    label={({ name, percent }) =>
                      `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`
                    }
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell
                        key={`status-cell-${entry.name}`}
                        fill={STATUS_COLORS[index % STATUS_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* c) Material Distribution BarChart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Sample Material Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={materialDistribution}
                margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" name="Samples" radius={[6, 6, 0, 0]} maxBarSize={72}>
                  {materialDistribution.map((entry) => {
                    const key = String(
                      entry.materialType || entry.name
                    ).toLowerCase();
                    return (
                      <Cell
                        key={`material-cell-${entry.name}`}
                        fill={MATERIAL_COLORS[key] || '#1a2847'}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* d) Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Approvals Table (Top 5) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold">
              Pending Approvals
            </CardTitle>
            <Link
              to="/approvals"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {pendingApprovals.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No pending approvals at the moment.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 font-medium">Sample Code</th>
                      <th className="pb-2 font-medium">Test</th>
                      <th className="pb-2 font-medium">Result</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {pendingApprovals.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40">
                        <td className="py-2.5 font-mono text-xs font-medium">
                          <Link
                            to={`/approvals/${item.id}`}
                            className="text-primary hover:underline"
                          >
                            {item.sampleCode}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-2">{item.testParameter}</td>
                        <td className="py-2.5 pr-2">
                          <StatusBadge status={item.result} />
                        </td>
                        <td className="py-2.5 pr-2">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap text-muted-foreground text-xs">
                          {formatDate(item.submittedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Calibrations List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold">
              Upcoming Calibrations
            </CardTitle>
            <Link
              to="/equipment/calibration"
              className="text-xs font-medium text-primary hover:underline"
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent>
            {calibrations.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No calibration records found.
              </p>
            ) : (
              <div className="divide-y">
                {calibrations.map((cal) => (
                  <div
                    key={cal.id}
                    className="flex items-center justify-between py-2.5 gap-3"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/equipment/${cal.equipmentId}`}
                        className="text-sm font-medium text-gray-900 hover:text-primary hover:underline truncate block"
                      >
                        {cal.equipmentName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        Next Due: {formatDate(cal.nextDueDate)}
                      </p>
                    </div>
                    <StatusBadge status={cal.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
