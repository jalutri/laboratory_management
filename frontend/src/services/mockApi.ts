import { delay, generateId } from '@/utils/helpers';
import * as mockData from '@/data/mockData';
import type {
  ApprovalAction,
  ApprovalComment,
  ApprovalHistoryEntry,
  ApprovalRecord,
  ApprovalStatus,
  AuditLog,
  CalibrationRecord,
  ChartDataPoint,
  DashboardStats,
  Equipment,
  EquipmentStatus,
  LabReport,
  MaintenanceRecord,
  MasterDataItem,
  MaterialType,
  Notification,
  PaginatedResponse,
  ReportStatus,
  Role,
  Sample,
  SampleStatus,
  TestCategory,
  TestParameter,
  TestResult,
  TestStatus,
  User,
  UserRole,
} from '@/types';

let samples = [...mockData.mockSamples];
let testResults = [...mockData.mockTestResults];
let approvalRecords = [...mockData.mockApprovalRecords];
let equipment = [...mockData.mockEquipment];
let notifications = [...mockData.mockNotifications];
const DELAY_MS = 300;

function paginate<T>(
  items: T[],
  page = 1,
  perPage = 10
): PaginatedResponse<T> {
  const total = items.length;
  const safePerPage = Math.max(1, perPage);
  const lastPage = Math.max(1, Math.ceil(total / safePerPage));
  const currentPage = Math.min(Math.max(1, page), lastPage);
  const start = (currentPage - 1) * safePerPage;

  return {
    data: items.slice(start, start + safePerPage),
    meta: {
      currentPage,
      lastPage,
      perPage: safePerPage,
      total,
    },
  };
}

function matchesSearch(
  fields: Array<string | number | undefined>,
  search?: string
): boolean {
  if (!search || !search.trim()) return true;
  const query = search.trim().toLowerCase();
  return fields.some(
    (field) => field !== undefined && String(field).toLowerCase().includes(query)
  );
}

// ============================================================================
// Dashboard
// ============================================================================

export async function getDashboardStats(): Promise<DashboardStats> {
  await delay(DELAY_MS);
  return { ...mockData.mockDashboardStats };
}

export async function getTestingTrends(): Promise<ChartDataPoint[]> {
  await delay(DELAY_MS);
  return [...mockData.mockTestingTrends];
}

export async function getStatusDistribution(): Promise<ChartDataPoint[]> {
  await delay(DELAY_MS);
  return [...mockData.mockStatusDistribution];
}

export async function getMaterialDistribution(): Promise<ChartDataPoint[]> {
  await delay(DELAY_MS);
  return [...mockData.mockMaterialDistribution];
}

// ============================================================================
// Samples
// ============================================================================

export async function getSamples(params?: {
  search?: string;
  status?: SampleStatus | string;
  materialType?: MaterialType | string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResponse<Sample>> {
  await delay(DELAY_MS);

  const filtered = samples.filter((sample) => {
    if (
      params?.status &&
      params.status !== 'all' &&
      sample.status !== params.status
    ) {
      return false;
    }
    if (
      params?.materialType &&
      params.materialType !== 'all' &&
      sample.materialType !== params.materialType
    ) {
      return false;
    }
    return matchesSearch(
      [
        sample.sampleCode,
        sample.productName,
        sample.supplier,
        sample.batchNumber,
        sample.registeredBy,
      ],
      params?.search
    );
  });

  return paginate(filtered, params?.page, params?.perPage);
}

export async function getSampleById(id: string): Promise<Sample> {
  await delay(DELAY_MS);
  const sample = samples.find((s) => s.id === id);
  if (!sample) {
    throw new Error(`Sample with ID "${id}" not found`);
  }
  return sample;
}

export async function createSample(
  data: Omit<Sample, 'id' | 'sampleCode' | 'createdAt' | 'updatedAt'> & {
    sampleCode?: string;
  }
): Promise<Sample> {
  await delay(DELAY_MS);
  const now = new Date().toISOString();
  const year = new Date().getFullYear();
  const nextSeq = String(samples.length + 1).padStart(4, '0');

  const newSample: Sample = {
    ...data,
    id: generateId(),
    sampleCode: data.sampleCode || `SMP-${year}-${nextSeq}`,
    createdAt: now,
    updatedAt: now,
  };

  samples = [newSample, ...samples];
  return newSample;
}

export async function updateSample(
  id: string,
  data: Partial<Sample>
): Promise<Sample> {
  await delay(DELAY_MS);
  const index = samples.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new Error(`Sample with ID "${id}" not found`);
  }

  const updated: Sample = {
    ...samples[index],
    ...data,
    id,
    updatedAt: new Date().toISOString(),
  };

  samples = samples.map((s) => (s.id === id ? updated : s));
  return updated;
}

export async function updateSampleStatus(
  id: string,
  status: SampleStatus
): Promise<Sample> {
  return updateSample(id, { status });
}

// ============================================================================
// Testing
// ============================================================================

export async function getTestResults(params?: {
  search?: string;
  status?: TestStatus | string;
  category?: TestCategory | string;
  sampleId?: string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResponse<TestResult>> {
  await delay(DELAY_MS);

  const filtered = testResults.filter((result) => {
    if (
      params?.status &&
      params.status !== 'all' &&
      result.status !== params.status
    ) {
      return false;
    }
    if (
      params?.category &&
      params.category !== 'all' &&
      result.testParameter.category !== params.category
    ) {
      return false;
    }
    if (params?.sampleId && result.sampleId !== params.sampleId) {
      return false;
    }
    return matchesSearch(
      [
        result.sampleCode,
        result.productName,
        result.testParameter.name,
        result.testedBy,
      ],
      params?.search
    );
  });

  return paginate(filtered, params?.page, params?.perPage);
}

export async function getTestResultById(id: string): Promise<TestResult> {
  await delay(DELAY_MS);
  const result = testResults.find((t) => t.id === id);
  if (!result) {
    throw new Error(`Test result with ID "${id}" not found`);
  }
  return result;
}

export async function createTestResult(
  data: Omit<TestResult, 'id' | 'createdAt'>
): Promise<TestResult> {
  await delay(DELAY_MS);
  const newResult: TestResult = {
    ...data,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };

  testResults = [newResult, ...testResults];
  return newResult;
}

export async function updateTestResult(
  id: string,
  data: Partial<TestResult>
): Promise<TestResult> {
  await delay(DELAY_MS);
  const index = testResults.findIndex((t) => t.id === id);
  if (index === -1) {
    throw new Error(`Test result with ID "${id}" not found`);
  }

  const updated: TestResult = {
    ...testResults[index],
    ...data,
    id,
  };

  testResults = testResults.map((t) => (t.id === id ? updated : t));
  return updated;
}

export async function updateTestStatus(
  id: string,
  status: TestStatus
): Promise<TestResult> {
  return updateTestResult(id, { status });
}

export async function getTestParameters(
  category?: TestCategory | string
): Promise<TestParameter[]> {
  await delay(DELAY_MS);
  if (category && category !== 'all') {
    return mockData.mockTestParameters.filter((p) => p.category === category);
  }
  return [...mockData.mockTestParameters];
}

// ============================================================================
// Approvals
// ============================================================================

const APPROVAL_ACTION_STATUS_MAP: Record<ApprovalAction, ApprovalStatus> = {
  verify: 'pending_manager',
  approve: 'approved',
  return: 'returned',
  reject: 'rejected',
  request_retest: 'returned',
};

export async function getApprovalRecords(params?: {
  status?: ApprovalStatus | string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResponse<ApprovalRecord>> {
  await delay(DELAY_MS);

  const filtered = approvalRecords.filter((record) => {
    if (
      params?.status &&
      params.status !== 'all' &&
      record.status !== params.status
    ) {
      return false;
    }
    return true;
  });

  return paginate(filtered, params?.page, params?.perPage);
}

export async function getApprovalById(id: string): Promise<ApprovalRecord> {
  await delay(DELAY_MS);
  const record = approvalRecords.find((a) => a.id === id);
  if (!record) {
    throw new Error(`Approval record with ID "${id}" not found`);
  }
  return record;
}

export async function processApproval(
  id: string,
  action: ApprovalAction,
  comment?: string,
  actor?: { userId?: string; userName?: string; userRole?: UserRole }
): Promise<ApprovalRecord> {
  await delay(DELAY_MS);
  const existing = approvalRecords.find((a) => a.id === id);
  if (!existing) {
    throw new Error(`Approval record with ID "${id}" not found`);
  }

  const now = new Date().toISOString();
  const nextStatus = APPROVAL_ACTION_STATUS_MAP[action];
  const defaultRole: UserRole =
    action === 'approve' || action === 'reject' ? 'manager' : 'supervisor';
  const userRole = actor?.userRole ?? defaultRole;
  const userName =
    actor?.userName ??
    (userRole === 'manager' ? 'Ir. Dewi Susanto' : 'Dr. Ahmad Hidayat');
  const userId = actor?.userId ?? (userRole === 'manager' ? '3' : '2');

  const newComment: ApprovalComment | null =
    comment && comment.trim()
      ? {
          id: generateId(),
          userId,
          userName,
          userRole,
          comment: comment.trim(),
          action,
          createdAt: now,
        }
      : null;

  const historyEntry: ApprovalHistoryEntry = {
    id: generateId(),
    action,
    performedBy: userName,
    performedByRole: userRole,
    comment: comment?.trim() || undefined,
    fromStatus: existing.status,
    toStatus: nextStatus,
    performedAt: now,
  };

  const updated: ApprovalRecord = {
    ...existing,
    status: nextStatus,
    currentReviewer:
      nextStatus === 'pending_manager' ? 'Ir. Dewi Susanto' : existing.currentReviewer,
    comments: newComment ? [...existing.comments, newComment] : existing.comments,
    history: [...existing.history, historyEntry],
  };

  approvalRecords = approvalRecords.map((a) => (a.id === id ? updated : a));

  // Sync corresponding test result status if applicable
  if (action === 'verify') {
    testResults = testResults.map((t) =>
      t.id === existing.testResultId
        ? { ...t, status: 'reviewed', reviewedBy: userName, reviewedAt: now }
        : t
    );
  } else if (action === 'approve') {
    testResults = testResults.map((t) =>
      t.id === existing.testResultId
        ? { ...t, status: 'approved', approvedBy: userName, approvedAt: now }
        : t
    );
  } else if (action === 'reject') {
    testResults = testResults.map((t) =>
      t.id === existing.testResultId ? { ...t, status: 'rejected' } : t
    );
  } else if (action === 'request_retest' || action === 'return') {
    testResults = testResults.map((t) =>
      t.id === existing.testResultId ? { ...t, status: 'retest' } : t
    );
  }

  return updated;
}

// ============================================================================
// Equipment
// ============================================================================

export async function getEquipment(params?: {
  search?: string;
  status?: EquipmentStatus | string;
  category?: string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResponse<Equipment>> {
  await delay(DELAY_MS);

  const filtered = equipment.filter((item) => {
    if (
      params?.status &&
      params.status !== 'all' &&
      item.status !== params.status
    ) {
      return false;
    }
    if (
      params?.category &&
      params.category !== 'all' &&
      item.category !== params.category
    ) {
      return false;
    }
    return matchesSearch(
      [
        item.equipmentCode,
        item.name,
        item.category,
        item.manufacturer,
        item.model,
        item.serialNumber,
        item.location,
      ],
      params?.search
    );
  });

  return paginate(filtered, params?.page, params?.perPage);
}

export async function getEquipmentById(id: string): Promise<Equipment> {
  await delay(DELAY_MS);
  const item = equipment.find((e) => e.id === id);
  if (!item) {
    throw new Error(`Equipment with ID "${id}" not found`);
  }
  return item;
}

export async function createEquipment(
  data: Omit<Equipment, 'id' | 'equipmentCode'> & { equipmentCode?: string }
): Promise<Equipment> {
  await delay(DELAY_MS);
  const nextSeq = String(equipment.length + 1).padStart(3, '0');

  const newEquipment: Equipment = {
    ...data,
    id: generateId(),
    equipmentCode: data.equipmentCode || `EQP-${nextSeq}`,
  };

  equipment = [newEquipment, ...equipment];
  return newEquipment;
}

export async function getCalibrationRecords(
  equipmentId?: string
): Promise<CalibrationRecord[]> {
  await delay(DELAY_MS);
  if (equipmentId) {
    return mockData.mockCalibrationRecords.filter(
      (c) => c.equipmentId === equipmentId
    );
  }
  return [...mockData.mockCalibrationRecords];
}

export async function getMaintenanceRecords(
  equipmentId?: string
): Promise<MaintenanceRecord[]> {
  await delay(DELAY_MS);
  if (equipmentId) {
    return mockData.mockMaintenanceRecords.filter(
      (m) => m.equipmentId === equipmentId
    );
  }
  return [...mockData.mockMaintenanceRecords];
}

// ============================================================================
// Reports
// ============================================================================

export async function getLabReports(params?: {
  search?: string;
  status?: ReportStatus | string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResponse<LabReport>> {
  await delay(DELAY_MS);

  const filtered = mockData.mockLabReports.filter((report) => {
    if (
      params?.status &&
      params.status !== 'all' &&
      report.status !== params.status
    ) {
      return false;
    }
    return matchesSearch(
      [
        report.reportCode,
        report.title,
        report.sampleCode,
        report.productName,
        report.createdBy,
      ],
      params?.search
    );
  });

  return paginate(filtered, params?.page, params?.perPage);
}

export async function getLabReportById(id: string): Promise<LabReport> {
  await delay(DELAY_MS);
  const report = mockData.mockLabReports.find((r) => r.id === id);
  if (!report) {
    throw new Error(`Lab report with ID "${id}" not found`);
  }
  return report;
}

// ============================================================================
// Users
// ============================================================================

export async function getUsers(): Promise<User[]> {
  await delay(DELAY_MS);
  return [...mockData.mockUsers];
}

// ============================================================================
// Notifications
// ============================================================================

export async function getNotifications(): Promise<Notification[]> {
  await delay(DELAY_MS);
  return [...notifications];
}

export async function markNotificationRead(id: string): Promise<Notification> {
  await delay(DELAY_MS);
  const existing = notifications.find((n) => n.id === id);
  if (!existing) {
    throw new Error(`Notification with ID "${id}" not found`);
  }

  const updated: Notification = { ...existing, isRead: true };
  notifications = notifications.map((n) => (n.id === id ? updated : n));
  return updated;
}

export async function markAllNotificationsRead(): Promise<void> {
  await delay(DELAY_MS);
  notifications = notifications.map((n) => ({ ...n, isRead: true }));
}

// ============================================================================
// Audit
// ============================================================================

export async function getAuditLogs(params?: {
  module?: string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResponse<AuditLog>> {
  await delay(DELAY_MS);

  const filtered = mockData.mockAuditLogs.filter((log) => {
    if (
      params?.module &&
      params.module !== 'all' &&
      log.module.toLowerCase() !== params.module.toLowerCase()
    ) {
      return false;
    }
    return true;
  });

  return paginate(filtered, params?.page, params?.perPage);
}

// ============================================================================
// Master Data
// ============================================================================

export async function getMasterData(
  category?: string
): Promise<MasterDataItem[]> {
  await delay(DELAY_MS);
  if (category && category !== 'all') {
    return mockData.mockMasterData.filter(
      (item) => item.category === category
    );
  }
  return [...mockData.mockMasterData];
}

export async function getRoles(): Promise<Role[]> {
  await delay(DELAY_MS);
  return [...mockData.mockRoles];
}
