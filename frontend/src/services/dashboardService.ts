import api from './api';
import type {
  ApiResponse,
  ApprovalStatus,
  CalibrationStatus,
  ChartDataPoint,
  DashboardStats,
} from '@/types';

export interface DashboardPendingApprovalItem {
  id: string;
  testResultId: string;
  sampleCode: string;
  testParameter: string;
  result: 'pass' | 'fail';
  status: ApprovalStatus;
  submittedAt: string;
}

export interface DashboardCalibrationItem {
  id: string;
  equipmentId: string;
  equipmentName: string;
  nextDueDate: string;
  status: CalibrationStatus;
}

export interface DashboardPayload {
  stats: DashboardStats;
  testingTrends: ChartDataPoint[];
  statusDistribution: ChartDataPoint[];
  materialDistribution: ChartDataPoint[];
  pendingApprovals: DashboardPendingApprovalItem[];
  upcomingCalibrations: DashboardCalibrationItem[];
}

export const dashboardService = {
  getDashboard: () => api.get<ApiResponse<DashboardPayload>>('/dashboard'),
};

export default dashboardService;
