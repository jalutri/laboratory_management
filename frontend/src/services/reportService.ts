import api from './api';
import type { ApiResponse, PaginatedResponse, ReportStatus } from '@/types';

export interface ApiReportResultItem {
  sampleCode?: string | null;
  productName?: string | null;
  materialType?: string | null;
  batchNumber?: string | null;
  receivedDate?: string | null;
  parameter?: string | null;
  method?: string | null;
  value?: string | number | null;
  unit?: string | null;
  specification?: string | null;
  evaluation?: 'pass' | 'fail' | null;
  status?: string | null;
}

export interface ApiLabReport {
  id: string;
  reportNumber: string;
  title: string;
  status: ReportStatus;
  version: number;
  hasPdf: boolean;
  createdBy?: string | null;
  reviewedBy?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  results?: ApiReportResultItem[];
  versions?: {
    version: number;
    title: string;
    createdAt?: string | null;
  }[];
  notes?: string | null;
  createdAt?: string | null;
}

export interface ReportQueryParams {
  search?: string;
  status?: ReportStatus;
  page?: number;
  per_page?: number;
}

export interface GenerateReportPayload {
  title: string;
  test_result_ids: number[];
  notes?: string;
}

export const reportService = {
  getAll: (params?: ReportQueryParams) =>
    api.get<PaginatedResponse<ApiLabReport>>('/reports', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<ApiLabReport>>(`/reports/${id}`),

  generate: (data: GenerateReportPayload) =>
    api.post<ApiResponse<ApiLabReport>>('/reports/generate', data),

  downloadPdf: async (id: string, fileName?: string) => {
    const response = await api.get<Blob>(`/reports/${id}/pdf`, {
      responseType: 'blob',
    });
    const blobUrl = URL.createObjectURL(
      new Blob([response.data], { type: 'application/pdf' })
    );
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || `report-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  },
};

export default reportService;
