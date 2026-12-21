import api from './api';
import type { ApiResponse, CalibrationStatus, PaginatedResponse } from '@/types';

export type ApiEquipmentOperationalStatus =
  | 'available'
  | 'in_use'
  | 'under_maintenance'
  | 'out_of_service';

export interface ApiAttachmentMeta {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

export interface ApiEquipment {
  id: string;
  equipmentCode: string;
  name: string;
  category?: string | null;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  location?: string | null;
  responsiblePerson?: string | null;
  operationalStatus: ApiEquipmentOperationalStatus;
  calibrationStatus: CalibrationStatus;
  lastCalibrationDate?: string | null;
  nextCalibrationDueDate?: string | null;
  purchaseDate?: string | null;
  warrantyExpiry?: string | null;
  notes?: string | null;
}

export interface ApiCalibrationRecord {
  id: string;
  equipmentId: string;
  equipmentCode?: string | null;
  equipmentName?: string | null;
  calibrationDate: string;
  nextDueDate: string;
  performedBy: string;
  certificateNumber?: string | null;
  result: 'pass' | 'fail' | 'conditional';
  status: CalibrationStatus;
  notes?: string | null;
  attachment?: ApiAttachmentMeta | null;
}

export interface ApiMaintenanceRecord {
  id: string;
  equipmentId: string;
  equipmentCode?: string | null;
  equipmentName: string;
  maintenanceType: 'preventive' | 'corrective' | 'emergency';
  description: string;
  performedBy: string;
  scheduledDate?: string | null;
  performedAt?: string | null;
  cost?: number | null;
  status: 'scheduled' | 'in_progress' | 'completed';
  attachment?: ApiAttachmentMeta | null;
}

export interface ApiEquipmentUsageRecord {
  id: string;
  usedAt?: string | null;
  analyst: string;
  sampleId?: string | null;
  sampleCode: string;
  purpose: string;
}

export interface EquipmentQueryParams {
  search?: string;
  status?: ApiEquipmentOperationalStatus;
  calibration_status?: CalibrationStatus;
  equipment_category_id?: number;
  page?: number;
  per_page?: number;
}

export interface CreateEquipmentPayload {
  equipment_code?: string;
  equipment_category_id: number;
  name: string;
  manufacturer: string;
  model: string;
  serial_number: string;
  location: string;
  purchase_date: string;
  warranty_expiry?: string;
  status?: ApiEquipmentOperationalStatus;
  calibration_status?: CalibrationStatus;
  notes?: string;
}

export interface UpdateEquipmentPayload {
  equipment_category_id?: number;
  name?: string;
  manufacturer?: string;
  model?: string;
  serial_number?: string;
  location?: string;
  purchase_date?: string;
  warranty_expiry?: string | null;
  status?: ApiEquipmentOperationalStatus;
  calibration_status?: CalibrationStatus;
  notes?: string | null;
}

async function openBlobPdf(url: string, fileName?: string) {
  const response = await api.get<Blob>(url, { responseType: 'blob' });
  const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!win) {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || 'attachment.pdf';
    link.click();
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

export const equipmentService = {
  getAll: (params?: EquipmentQueryParams) =>
    api.get<PaginatedResponse<ApiEquipment>>('/equipment', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<ApiEquipment>>(`/equipment/${id}`),

  create: (data: CreateEquipmentPayload) =>
    api.post<ApiResponse<ApiEquipment>>('/equipment', data),

  update: (id: string, data: UpdateEquipmentPayload) =>
    api.put<ApiResponse<ApiEquipment>>(`/equipment/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/equipment/${id}`),

  getUsageHistory: (id: string) =>
    api.get<PaginatedResponse<ApiEquipmentUsageRecord>>(`/equipment/${id}/usage`),

  getCalibrations: (params?: { equipment_id?: number; page?: number; per_page?: number }) =>
    api.get<PaginatedResponse<ApiCalibrationRecord>>('/calibrations', { params }),

  createCalibration: (formData: FormData) =>
    api.post<ApiResponse<ApiCalibrationRecord>>('/calibrations', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateCalibration: (id: string, formData: FormData) => {
    formData.append('_method', 'PUT');
    return api.post<ApiResponse<ApiCalibrationRecord>>(`/calibrations/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  deleteCalibration: (id: string) =>
    api.delete<ApiResponse<null>>(`/calibrations/${id}`),

  openCalibrationPdf: (id: string, fileName?: string) =>
    openBlobPdf(`/calibrations/${id}/attachment`, fileName),

  getMaintenance: (params?: { equipment_id?: number; page?: number; per_page?: number }) =>
    api.get<PaginatedResponse<ApiMaintenanceRecord>>('/maintenance', { params }),

  createMaintenance: (formData: FormData) =>
    api.post<ApiResponse<ApiMaintenanceRecord>>('/maintenance', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateMaintenance: (id: string, formData: FormData) => {
    formData.append('_method', 'PUT');
    return api.post<ApiResponse<ApiMaintenanceRecord>>(`/maintenance/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  deleteMaintenance: (id: string) =>
    api.delete<ApiResponse<null>>(`/maintenance/${id}`),

  openMaintenancePdf: (id: string, fileName?: string) =>
    openBlobPdf(`/maintenance/${id}/attachment`, fileName),
};

export default equipmentService;
