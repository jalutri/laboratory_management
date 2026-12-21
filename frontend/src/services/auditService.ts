import api from './api';
import type { AuditLog, ApiResponse, PaginatedResponse } from '@/types';

export interface AuditQueryParams {
  module?: string;
  userId?: string;
  action?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  perPage?: number;
}

export const auditService = {
  getAll: (params?: AuditQueryParams) =>
    api.get<PaginatedResponse<AuditLog>>('/audit-logs', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<AuditLog>>(`/audit-logs/${id}`),

  exportLogs: (params?: {
    module?: string;
    startDate?: string;
    endDate?: string;
  }) =>
    api.get<Blob>('/audit-logs/export', { params, responseType: 'blob' }),
};

export default auditService;
