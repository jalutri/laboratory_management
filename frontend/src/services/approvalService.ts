import api from './api';
import type {
  ApiResponse,
  ApprovalAction,
  ApprovalRecord,
  ApprovalStatus,
  PaginatedResponse,
} from '@/types';

export interface ApprovalQueryParams {
  status?: ApprovalStatus;
  page?: number;
  perPage?: number;
}

export interface ProcessApprovalPayload {
  action: ApprovalAction;
  comment?: string;
}

export const approvalService = {
  getAll: (params?: ApprovalQueryParams) =>
    api.get<PaginatedResponse<ApprovalRecord>>('/approvals', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<ApprovalRecord>>(`/approvals/${id}`),

  process: (id: string, data: ProcessApprovalPayload) =>
    api.post<ApiResponse<ApprovalRecord>>(`/approvals/${id}/process`, data),

  verify: (id: string, comment?: string) =>
    api.post<ApiResponse<ApprovalRecord>>(`/approvals/${id}/verify`, {
      comment,
    }),

  approve: (id: string, comment?: string) =>
    api.post<ApiResponse<ApprovalRecord>>(`/approvals/${id}/approve`, {
      comment,
    }),

  returnForCorrection: (id: string, comment: string) =>
    api.post<ApiResponse<ApprovalRecord>>(`/approvals/${id}/return`, {
      comment,
    }),

  reject: (id: string, comment: string) =>
    api.post<ApiResponse<ApprovalRecord>>(`/approvals/${id}/reject`, {
      comment,
    }),
};

export default approvalService;
