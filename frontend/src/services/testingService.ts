import api from './api';
import type { ApiResponse, PaginatedResponse, TestCategory } from '@/types';

export interface ApiTestResultApproval {
  id: string;
  stage: string;
  action: string;
  fromStatus: string;
  toStatus: string;
  reviewer?: string | null;
  reviewerRole: string;
  comment?: string | null;
  reviewedAt?: string | null;
}

export interface ApiTestResult {
  id: string;
  sampleId: string;
  sampleCode?: string | null;
  productName?: string | null;
  materialType?: string | null;
  parameter?: {
    id: string;
    code: string;
    name: string;
    category?: string;
  } | null;
  method?: {
    id: string;
    code: string;
    name: string;
    standardReference?: string | null;
  } | null;
  equipment?: {
    id: string;
    equipmentCode: string;
    name: string;
    calibrationStatus?: string;
  } | null;
  attemptNumber: number;
  isRetest: boolean;
  parentResultId?: string | null;
  numericValue: number | null;
  textValue: string | null;
  unit: string;
  specificationVersion?: number | null;
  specificationSnapshot?: {
    standard_label?: string;
    min_value?: number | null;
    max_value?: number | null;
    expected_text?: string | null;
    source_reference?: string | null;
  } | null;
  evaluation: 'pass' | 'fail';
  status: string;
  analyst?: string | null;
  testedAt?: string | null;
  notes?: string | null;
  approvals?: ApiTestResultApproval[];
  createdAt?: string | null;
}

export interface ApiTestRequest {
  id: string;
  requestCode: string;
  sampleId: string;
  sampleCode?: string | null;
  priority: string;
  status: string;
  parameters?: {
    id: string;
    parameterId: string;
    name?: string | null;
    unit?: string | null;
    status: string;
  }[];
}

export interface ApiEquipmentOption {
  id: string;
  equipmentCode: string;
  name: string;
  status: string;
  calibrationStatus: string;
}

export interface TestingQueryParams {
  search?: string;
  status?: string;
  category?: TestCategory;
  sample_id?: number;
  page?: number;
  per_page?: number;
}

export interface CreateTestResultPayload {
  test_request_parameter_id: number;
  test_method_id?: number;
  equipment_id?: number;
  numeric_value?: number;
  text_value?: string;
  notes?: string;
  submit?: boolean;
}

export interface UpdateTestResultPayload {
  numeric_value?: number;
  text_value?: string;
  notes?: string;
  revision_reason?: string;
}

export const testingService = {
  getAll: (params?: TestingQueryParams) =>
    api.get<PaginatedResponse<ApiTestResult>>('/test-results', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<ApiTestResult>>(`/test-results/${id}`),

  create: (data: CreateTestResultPayload) =>
    api.post<ApiResponse<ApiTestResult>>('/test-results', data),

  update: (id: string, data: UpdateTestResultPayload) =>
    api.put<ApiResponse<ApiTestResult>>(`/test-results/${id}`, data),

  submit: (id: string, comment?: string) =>
    api.post<ApiResponse<ApiTestResult>>(`/test-results/${id}/submit`, { comment }),

  verify: (id: string, comment?: string) =>
    api.post<ApiResponse<ApiTestResult>>(`/test-results/${id}/verify`, { comment }),

  returnResult: (id: string, comment: string) =>
    api.post<ApiResponse<ApiTestResult>>(`/test-results/${id}/return`, { comment }),

  approve: (id: string, comment?: string) =>
    api.post<ApiResponse<ApiTestResult>>(`/test-results/${id}/approve`, { comment }),

  requestRetest: (id: string, comment: string) =>
    api.post<ApiResponse<ApiTestResult>>(`/test-results/${id}/request-retest`, { comment }),

  getTestRequestsBySample: (sampleId: string | number) =>
    api.get<PaginatedResponse<ApiTestRequest>>('/test-requests', {
      params: { sample_id: sampleId, per_page: 50 },
    }),

  createTestRequest: (data: { sample_id: number; parameter_ids: number[] }) =>
    api.post<ApiResponse<ApiTestRequest>>('/test-requests', data),

  getEquipmentList: () =>
    api.get<PaginatedResponse<ApiEquipmentOption>>('/equipment', {
      params: { per_page: 100 },
    }),
};

export default testingService;
