import api from './api';
import type {
  ApiResponse,
  ApprovalAction,
  ApprovalComment,
  ApprovalHistoryEntry,
  ApprovalRecord,
  ApprovalStatus,
  MaterialType,
  PaginatedResponse,
  TestCategory,
  TestResult,
  TestStatus,
  UserRole,
} from '@/types';

export interface ApprovalQueryParams {
  status?: ApprovalStatus;
  page?: number;
  perPage?: number;
}

interface RawApprovalEntry {
  id: string;
  stage?: string;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  reviewer?: string | null;
  reviewerRole?: string | null;
  comment?: string | null;
  reviewedAt?: string | null;
}

interface RawTestResult {
  id: string;
  sampleId: string;
  sampleCode?: string | null;
  productName?: string | null;
  materialType?: string | null;
  parameter?: {
    id: string;
    code?: string;
    name?: string;
    category?: string | null;
  } | null;
  method?: {
    id: string;
    code?: string;
    name?: string;
    standardReference?: string | null;
  } | null;
  numericValue?: number | null;
  textValue?: string | null;
  unit?: string | null;
  specificationSnapshot?: {
    min?: number | null;
    max?: number | null;
    target?: string | null;
    standard?: string | null;
  } | null;
  evaluation?: string | null;
  status: string;
  analyst?: string | null;
  testedAt?: string | null;
  notes?: string | null;
  approvals?: RawApprovalEntry[];
  createdAt?: string | null;
}

function normalizeStatus(status: string): ApprovalStatus {
  switch (status) {
    case 'pending_supervisor':
    case 'pending_supervisor_review':
      return 'pending_supervisor';
    case 'pending_manager':
    case 'pending_manager_approval':
      return 'pending_manager';
    case 'approved':
      return 'approved';
    case 'rejected':
      return 'rejected';
    case 'returned':
    case 'returned_by_supervisor':
    case 'returned_by_manager':
    case 'retest_required':
    case 'retest_requested':
      return 'returned';
    default:
      return 'pending_supervisor';
  }
}

function normalizeAction(action: string): ApprovalAction {
  switch (action) {
    case 'verify':
    case 'return':
    case 'approve':
    case 'reject':
    case 'request_retest':
      return action;
    default:
      return 'verify';
  }
}

function normalizeRole(role?: string | null): UserRole {
  switch (role) {
    case 'analyst':
    case 'supervisor':
    case 'manager':
    case 'admin':
    case 'viewer':
      return role;
    default:
      return 'supervisor';
  }
}

function normalizeMaterialType(material?: string | null): MaterialType {
  const value = (material || '').toLowerCase();
  if (value.includes('shrimp') || value.includes('udang')) return 'shrimp';
  if (value.includes('crab') || value.includes('kepiting') || value.includes('rajungan'))
    return 'crab';
  return 'fish';
}

function normalizeCategory(category?: string | null): TestCategory {
  if (category === 'microbiology') return 'microbiology';
  if (category === 'physical') return 'physical';
  return 'chemical';
}

function mapToTestStatus(status: string): TestStatus {
  switch (status) {
    case 'pending_supervisor':
    case 'pending_supervisor_review':
      return 'completed';
    case 'pending_manager':
    case 'pending_manager_approval':
      return 'reviewed';
    case 'approved':
      return 'approved';
    case 'rejected':
      return 'rejected';
    case 'returned':
    case 'returned_by_supervisor':
    case 'returned_by_manager':
    case 'retest_required':
    case 'retest_requested':
      return 'retest';
    default:
      return 'in_progress';
  }
}

function formatSpecSnapshot(
  spec?: RawTestResult['specificationSnapshot'],
  unit?: string | null
): string | undefined {
  if (!spec) return undefined;
  if (spec.standard) return spec.standard;
  if (spec.target) return spec.target;
  const suffix = unit ? ` ${unit}` : '';
  if (spec.min != null && spec.max != null) {
    return `${spec.min} - ${spec.max}${suffix}`;
  }
  if (spec.max != null) return `Max ${spec.max}${suffix}`;
  if (spec.min != null) return `Min ${spec.min}${suffix}`;
  return undefined;
}

function mapRawToApprovalRecord(raw: RawTestResult): ApprovalRecord {
  const approvals = raw.approvals ?? [];

  const comments: ApprovalComment[] = approvals
    .filter((a) => Boolean(a.comment))
    .map((a) => ({
      id: a.id,
      userId: a.id,
      userName: a.reviewer || 'Reviewer',
      userRole: normalizeRole(a.reviewerRole),
      comment: a.comment || '',
      action: normalizeAction(a.action),
      createdAt: a.reviewedAt || raw.createdAt || new Date().toISOString(),
    }));

  const history: ApprovalHistoryEntry[] = approvals.map((a) => ({
    id: a.id,
    action: normalizeAction(a.action),
    performedBy: a.reviewer || 'System',
    performedByRole: normalizeRole(a.reviewerRole),
    comment: a.comment || undefined,
    fromStatus: a.fromStatus || 'pending_supervisor',
    toStatus: a.toStatus || raw.status,
    performedAt: a.reviewedAt || raw.createdAt || new Date().toISOString(),
  }));

  const value =
    raw.numericValue !== null && raw.numericValue !== undefined
      ? raw.numericValue
      : raw.textValue ?? '-';

  return {
    id: String(raw.id),
    testResultId: String(raw.id),
    sampleCode: raw.sampleCode || `SMP-${raw.sampleId}`,
    productName: raw.productName || '-',
    testParameter: raw.parameter?.name || '-',
    value,
    unit: raw.unit || '',
    result: raw.evaluation === 'fail' ? 'fail' : 'pass',
    status: normalizeStatus(raw.status),
    submittedBy: raw.analyst || 'Analyst',
    submittedAt: raw.testedAt || raw.createdAt || new Date().toISOString(),
    comments,
    history,
  };
}

function mapRawToTestResult(raw: RawTestResult): TestResult {
  const value =
    raw.numericValue !== null && raw.numericValue !== undefined
      ? raw.numericValue
      : raw.textValue ?? '-';

  return {
    id: String(raw.id),
    sampleId: String(raw.sampleId),
    sampleCode: raw.sampleCode || `SMP-${raw.sampleId}`,
    productName: raw.productName || '-',
    materialType: normalizeMaterialType(raw.materialType),
    testParameter: {
      id: raw.parameter?.id || '0',
      name: raw.parameter?.name || '-',
      category: normalizeCategory(raw.parameter?.category),
      unit: raw.unit || '',
      method: raw.method?.name || raw.method?.code || undefined,
      specification: raw.specificationSnapshot
        ? {
            min: raw.specificationSnapshot.min ?? undefined,
            max: raw.specificationSnapshot.max ?? undefined,
            standard: raw.specificationSnapshot.standard ?? undefined,
          }
        : undefined,
    },
    value,
    unit: raw.unit || '',
    specification: formatSpecSnapshot(raw.specificationSnapshot, raw.unit),
    result:
      raw.evaluation === 'pass' || raw.evaluation === 'fail'
        ? raw.evaluation
        : 'pending',
    status: mapToTestStatus(raw.status),
    testedBy: raw.analyst || 'Analyst',
    testedAt: raw.testedAt || raw.createdAt || new Date().toISOString(),
    notes: raw.notes || undefined,
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export const approvalService = {
  getAll: async (
    params?: ApprovalQueryParams
  ): Promise<PaginatedResponse<ApprovalRecord>> => {
    const res = await api.get<PaginatedResponse<RawTestResult>>('/test-results', {
      params: {
        status: params?.status,
        page: params?.page,
        per_page: params?.perPage,
      },
    });
    return {
      ...res.data,
      data: (res.data.data ?? []).map(mapRawToApprovalRecord),
    };
  },

  getDetailById: async (
    id: string
  ): Promise<{ approval: ApprovalRecord; testResult: TestResult }> => {
    const res = await api.get<ApiResponse<RawTestResult>>(`/test-results/${id}`);
    const raw = res.data.data;
    return {
      approval: mapRawToApprovalRecord(raw),
      testResult: mapRawToTestResult(raw),
    };
  },

  process: async (
    id: string,
    action: ApprovalAction,
    comment: string
  ): Promise<ApprovalRecord> => {
    let endpoint = `/test-results/${id}/verify`;
    if (action === 'approve') endpoint = `/test-results/${id}/approve`;
    else if (action === 'return' || action === 'reject')
      endpoint = `/test-results/${id}/return`;
    else if (action === 'request_retest')
      endpoint = `/test-results/${id}/request-retest`;

    const res = await api.post<ApiResponse<RawTestResult>>(endpoint, {
      comment,
    });
    return mapRawToApprovalRecord(res.data.data);
  },
};

export default approvalService;
