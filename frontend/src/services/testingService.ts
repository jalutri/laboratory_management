import api from './api';
import type {
  ApiResponse,
  PaginatedResponse,
  TestCategory,
  TestParameter,
  TestResult,
  TestStatus,
} from '@/types';

export interface TestingQueryParams {
  search?: string;
  status?: TestStatus;
  category?: TestCategory;
  sampleId?: string;
  page?: number;
  perPage?: number;
}

export const testingService = {
  getAll: (params?: TestingQueryParams) =>
    api.get<PaginatedResponse<TestResult>>('/test-results', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<TestResult>>(`/test-results/${id}`),

  create: (data: Partial<TestResult>) =>
    api.post<ApiResponse<TestResult>>('/test-results', data),

  update: (id: string, data: Partial<TestResult>) =>
    api.put<ApiResponse<TestResult>>(`/test-results/${id}`, data),

  updateStatus: (id: string, status: TestStatus) =>
    api.patch<ApiResponse<TestResult>>(`/test-results/${id}/status`, { status }),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/test-results/${id}`),

  getParameters: (category?: TestCategory) =>
    api.get<ApiResponse<TestParameter[]>>('/test-parameters', {
      params: { category },
    }),
};

export default testingService;
