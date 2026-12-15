import { useState, useEffect, useCallback } from 'react';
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
import { isAxiosError } from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
  RefreshCw,
} from 'lucide-react';
import dashboardService, {
  type DashboardCalibrationItem,
  type DashboardPendingApprovalItem,
} from '@/services/dashboardService';
import type { DashboardStats, ChartDataPoint } from '@/types';
import { formatDate } from '@/utils/helpers';

const STATUS_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4'];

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
  const byMonth = new Map<string, ChartDataPoint>();
  raw.forEach((item) => {
    byMonth.set(String(item.name).slice(0, 3), item);
  });

  return MONTHS_12.map((month) => {
    const existing = byMonth.get(month);
    const micro = Number(existing?.microbiology ?? 0);
    const chem = Number(existing?.chemical ?? 0);
    const phys = Number(existing?.physical ?? 0);
    const total = existing?.value !== undefined ? Number(existing.value) : micro + chem + phys;
    return {
      name: month,
      value: total,
      microbiology: micro,
      chemical: chem,
      physical: phys,
    };
  });
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [testingTrends, setTestingTrends] = useState<ChartDataPoint[]>([]);
  const [statusDistribution, setStatusDistribution] = useState<ChartDataPoint[]>([]);
  const [materialDistribution, setMaterialDistribution] = useState<ChartDataPoint[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<DashboardPendingApprovalItem[]>([]);
  const [calibrations, setCalibrations] = useState<DashboardCalibrationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const response = await dashboardService.getDashboard();
      const payload = response.data.data;

      setStats(payload.stats);
      setTestingTrends(normalizeTrendsData(payload.testingTrends ?? []));
      setStatusDistribution(payload.statusDistribution ?? []);
      setMaterialDistribution(payload.materialDistribution ?? []);
      setPendingApprovals(payload.pendingApprovals ?? []);
      setCalibrations(payload.upcomingCalibrations ?? []);
    } catch (err) {
      let message = 'Failed to load dashboard data from API.';
      if (isAxiosError(err)) {
        const apiMessage = (err.response?.data as { message?: string } | undefined)?.message;
        if (apiMessage) {
          message = apiMessage;
        } else if (!err.response) {
          message =
            'Cannot reach backend API server. Make sure Laravel server is running.';
        }
      } else if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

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
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-destructive">
            <div className="flex items-center gap-3 min-w-0">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span className="text-sm break-words">{error}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => loadDashboardData()}
              className="shrink-0"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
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
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <PageHeader
          title="Laboratory Dashboard"
          description="Real-time overview of seafood testing operations, approvals, and instrument calibration"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => loadDashboardData(true)}
          disabled={refreshing}
          className="self-start sm:self-auto shrink-0"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* a) Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {summaryCards.map((card) => {
          const IconComponent = card.icon;
          return (
            <Card key={card.label} className="hover:shadow-md transition-shadow min-w-0">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between mb-2.5 sm:mb-3">
                  <div
                    className={`h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center shrink-0 ${card.circleBg}`}
                  >
                    <IconComponent className={`h-4 w-4 sm:h-5 sm:w-5 ${card.iconColor}`} />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                  {card.value}
                </div>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mt-1 line-clamp-2">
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
                  <span className="truncate">{card.trend}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* b) Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Testing Trends LineChart */}
        <Card className="min-w-0">
          <CardHeader className="pb-2 sm:pb-4">
            <CardTitle className="text-sm sm:text-base font-semibold">
              Testing Trends (12 Months)
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <div className="h-64 sm:h-72 lg:h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={testingTrends}
                  margin={{ top: 5, right: 12, left: -12, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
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
        <Card className="min-w-0">
          <CardHeader className="pb-2 sm:pb-4">
            <CardTitle className="text-sm sm:text-base font-semibold">
              Testing Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            {statusDistribution.length === 0 ? (
              <div className="h-64 sm:h-72 lg:h-80 flex items-center justify-center text-sm text-muted-foreground">
                No sample status data available.
              </div>
            ) : (
              <div className="h-64 sm:h-72 lg:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="46%"
                      outerRadius="72%"
                      innerRadius="42%"
                      paddingAngle={3}
                    >
                      {statusDistribution.map((entry, index) => (
                        <Cell
                          key={`status-cell-${entry.name}`}
                          fill={STATUS_COLORS[index % STATUS_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* c) Material Distribution BarChart */}
      <Card className="min-w-0">
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-sm sm:text-base font-semibold">
            Sample Material Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 sm:px-6">
          {materialDistribution.length === 0 ? (
            <div className="h-52 sm:h-56 flex items-center justify-center text-sm text-muted-foreground">
              No material distribution data available.
            </div>
          ) : (
            <div className="h-52 sm:h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={materialDistribution}
                  margin={{ top: 5, right: 12, left: -12, bottom: 5 }}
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
          )}
        </CardContent>
      </Card>

      {/* d) Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Pending Approvals Table (Top 5) */}
        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm sm:text-base font-semibold">
              Pending Approvals
            </CardTitle>
            <Link
              to="/approvals"
              className="text-xs font-medium text-primary hover:underline shrink-0"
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
              <>
                {/* Mobile card view */}
                <div className="space-y-3 sm:hidden">
                  {pendingApprovals.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border p-3 space-y-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/approvals/${item.id}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          {item.sampleCode}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(item.submittedAt)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-gray-900">
                        {item.testParameter}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.result} />
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop/tablet table view */}
                <div className="hidden sm:block overflow-x-auto">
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
                          <td className="py-2.5 pr-2 font-mono text-xs font-medium whitespace-nowrap">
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
              </>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Calibrations List */}
        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm sm:text-base font-semibold">
              Upcoming Calibrations
            </CardTitle>
            <Link
              to="/equipment/calibration"
              className="text-xs font-medium text-primary hover:underline shrink-0"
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
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between py-2.5 gap-2 sm:gap-3"
                  >
                    <div className="min-w-0 flex-1">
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
                    <div className="shrink-0">
                      <StatusBadge status={cal.status} />
                    </div>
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
