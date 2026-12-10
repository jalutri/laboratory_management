import api from './api';
import type {
  ApiResponse,
  CalibrationRecord,
  Equipment,
  EquipmentStatus,
  MaintenanceRecord,
  PaginatedResponse,
} from '@/types';

export interface EquipmentQueryParams {
  search?: string;
  status?: EquipmentStatus;
  category?: string;
  page?: number;
  perPage?: number;
}

export const equipmentService = {
  getAll: (params?: EquipmentQueryParams) =>
    api.get<PaginatedResponse<Equipment>>('/equipment', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Equipment>>(`/equipment/${id}`),

  create: (data: Partial<Equipment>) =>
    api.post<ApiResponse<Equipment>>('/equipment', data),

  update: (id: string, data: Partial<Equipment>) =>
    api.put<ApiResponse<Equipment>>(`/equipment/${id}`, data),

  delete: (id: string) => api.delete<ApiResponse<null>>(`/equipment/${id}`),

  getCalibrations: (equipmentId?: string) =>
    api.get<ApiResponse<CalibrationRecord[]>>('/equipment/calibrations', {
      params: { equipmentId },
    }),

  createCalibration: (
    equipmentId: string,
    data: Partial<CalibrationRecord>
  ) =>
    api.post<ApiResponse<CalibrationRecord>>(
      `/equipment/${equipmentId}/calibrations`,
      data
    ),

  getMaintenance: (equipmentId?: string) =>
    api.get<ApiResponse<MaintenanceRecord[]>>('/equipment/maintenance', {
      params: { equipmentId },
    }),

  createMaintenance: (
    equipmentId: string,
    data: Partial<MaintenanceRecord>
  ) =>
    api.post<ApiResponse<MaintenanceRecord>>(
      `/equipment/${equipmentId}/maintenance`,
      data
    ),
};

export default equipmentService;
