import api from './api';
import type {
  ApiResponse,
  PaginatedResponse,
  Priority,
  SampleStatus,
  TestCategory,
} from '@/types';

export interface ApiSample {
  id: string;
  sampleCode: string;
  product?: {
    id: string;
    code: string;
    name: string;
    scientificName?: string | null;
  } | null;
  materialType?: {
    id: string;
    code: string;
    name: string;
  } | null;
  supplier?: {
    id: string;
    code: string;
    name: string;
  } | null;
  batchNumber: string;
  productionDate?: string | null;
  expiryDate?: string | null;
  receivedDate: string;
  receivedTime?: string | null;
  quantity: number;
  unit: string;
  sampleCondition?: string | null;
  priority: Priority;
  requestedTestCategories: TestCategory[];
  status: SampleStatus;
  notes?: string | null;
  receivedBy?: string | null;
  attachments?: {
    id: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiSampleTestResult {
  id: string;
  sampleId: string;
  sampleCode?: string;
  parameter?: {
    id: string;
    code: string;
    name: string;
    category?: string;
  } | null;
  numericValue: number | null;
  textValue: string | null;
  unit: string;
  evaluation: 'pass' | 'fail';
  status: string;
  analyst?: string | null;
  testedAt?: string | null;
}

export interface SampleQueryParams {
  search?: string;
  status?: SampleStatus;
  priority?: Priority;
  material_type_id?: number;
  page?: number;
  per_page?: number;
}

export interface CreateSamplePayload {
  product_id: number;
  material_type_id: number;
  supplier_id: number;
  batch_number: string;
  received_date: string;
  quantity: number;
  unit: string;
  priority: Priority;
  requested_test_categories: TestCategory[];
  notes?: string;
}

export interface UpdateSamplePayload {
  product_id?: number;
  material_type_id?: number;
  supplier_id?: number;
  batch_number?: string;
  received_date?: string;
  quantity?: number;
  unit?: string;
  priority?: Priority;
  status?: SampleStatus;
  notes?: string;
}

export const sampleService = {
  getAll: (params?: SampleQueryParams) =>
    api.get<PaginatedResponse<ApiSample>>('/samples', { params }),

  getById: (id: string) => api.get<ApiResponse<ApiSample>>(`/samples/${id}`),

  create: (data: CreateSamplePayload) =>
    api.post<ApiResponse<ApiSample>>('/samples', data),

  update: (id: string, data: UpdateSamplePayload) =>
    api.put<ApiResponse<ApiSample>>(`/samples/${id}`, data),

  getTestResults: (sampleId: string) =>
    api.get<PaginatedResponse<ApiSampleTestResult>>('/test-results', {
      params: { sample_id: sampleId, per_page: 50 },
    }),
};

export default sampleService;
