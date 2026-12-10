import api from './api';
import type {
  ApiResponse,
  MaterialType,
  PaginatedResponse,
  Sample,
  SampleStatus,
} from '@/types';

export interface SampleQueryParams {
  search?: string;
  status?: SampleStatus;
  materialType?: MaterialType;
  page?: number;
  perPage?: number;
}

export const sampleService = {
  getAll: (params?: SampleQueryParams) =>
    api.get<PaginatedResponse<Sample>>('/samples', { params }),

  getById: (id: string) => api.get<ApiResponse<Sample>>(`/samples/${id}`),

  create: (data: Omit<Sample, 'id' | 'sampleCode' | 'createdAt' | 'updatedAt'>) =>
    api.post<ApiResponse<Sample>>('/samples', data),

  update: (id: string, data: Partial<Sample>) =>
    api.put<ApiResponse<Sample>>(`/samples/${id}`, data),

  updateStatus: (id: string, status: SampleStatus) =>
    api.patch<ApiResponse<Sample>>(`/samples/${id}/status`, { status }),

  delete: (id: string) => api.delete<ApiResponse<null>>(`/samples/${id}`),
};

export default sampleService;
