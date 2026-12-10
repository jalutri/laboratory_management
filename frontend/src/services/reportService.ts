import api from './api';
import type {
  ApiResponse,
  LabReport,
  PaginatedResponse,
  ReportStatus,
} from '@/types';

export interface ReportQueryParams {
  search?: string;
  status?: ReportStatus;
  page?: number;
  perPage?: number;
}

export const reportService = {
  getAll: (params?: ReportQueryParams) =>
    api.get<PaginatedResponse<LabReport>>('/reports', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<LabReport>>(`/reports/${id}`),

  create: (data: Partial<LabReport>) =>
    api.post<ApiResponse<LabReport>>('/reports', data),

  update: (id: string, data: Partial<LabReport>) =>
    api.put<ApiResponse<LabReport>>(`/reports/${id}`, data),

  updateStatus: (id: string, status: ReportStatus) =>
    api.patch<ApiResponse<LabReport>>(`/reports/${id}/status`, { status }),

  downloadPdf: (id: string) =>
    api.get<Blob>(`/reports/${id}/pdf`, { responseType: 'blob' }),

  delete: (id: string) => api.delete<ApiResponse<null>>(`/reports/${id}`),
};

export default reportService;
