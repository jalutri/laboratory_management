import api from './api';
import type {
  ApiResponse,
  CalibrationRecord,
  CalibrationStatus,
  Equipment,
  EquipmentStatus,
  MaintenanceRecord,
  PaginatedResponse,
} from '@/types';

export interface EquipmentQueryParams {
  search?: string;
  status?: EquipmentStatus | string;
  category?: string;
  page?: number;
  perPage?: number;
}

export interface EquipmentUsageLog {
  id: string;
  date: string;
  analyst: string;
  sampleCode: string;
  purpose: string;
}

interface RawEquipment {
  id: string;
  equipmentCode: string;
  name: string;
  category?: string | null;
  brand?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  location?: string | null;
  operationalStatus?: string | null;
  status?: string | null;
  calibrationStatus?: string | null;
  lastCalibrationDate?: string | null;
  nextCalibrationDueDate?: string | null;
  nextCalibrationDate?: string | null;
  purchaseDate?: string | null;
  warrantyExpiry?: string | null;
  notes?: string | null;
}

interface RawCalibration {
  id: string;
  equipmentId: string;
  equipmentName?: string | null;
  calibrationDate?: string | null;
  nextDueDate?: string | null;
  performedBy?: string | null;
  certificateNumber?: string | null;
  result?: string | null;
  notes?: string | null;
  status?: string | null;
}

interface RawMaintenance {
  id: number | string;
  equipment_id?: number | string;
  equipmentId?: string;
  equipment?: { id?: number | string; name?: string } | null;
  equipmentName?: string | null;
  maintenance_type?: string;
  maintenanceType?: string;
  description?: string;
  performed_by?: string;
  performedBy?: string;
  performed_at?: string | null;
  performedAt?: string | null;
  scheduled_date?: string | null;
  cost?: number | string | null;
  next_scheduled?: string | null;
  status?: string;
}

interface RawUsage {
  id: number | string;
  used_at?: string | null;
  purpose?: string | null;
  user?: { name?: string } | null;
  sample?: { sample_code?: string } | null;
}

function mapOperationalStatus(
  opStatus?: string | null,
  calStatus?: string | null
): EquipmentStatus {
  if (opStatus === 'under_maintenance' || opStatus === 'maintenance') {
    return 'maintenance';
  }
  if (opStatus === 'out_of_service') return 'out_of_service';
  if (opStatus === 'retired') return 'retired';
  if (calStatus === 'overdue' || calStatus === 'due_soon' || calStatus === 'expired') {
    return 'calibration_due';
  }
  return 'operational';
}

function mapCalibrationStatus(status?: string | null): CalibrationStatus {
  if (status === 'due_soon') return 'due_soon';
  if (status === 'overdue' || status === 'out_of_tolerance') return 'overdue';
  if (status === 'expired') return 'expired';
  return 'valid';
}

function mapEquipment(raw: RawEquipment): Equipment {
  const calStatus = mapCalibrationStatus(raw.calibrationStatus);
  const opStatus = raw.operationalStatus ?? raw.status;
  return {
    id: String(raw.id),
    equipmentCode: raw.equipmentCode,
    name: raw.name,
    category: raw.category || 'Analytical',
    manufacturer: raw.brand ?? raw.manufacturer ?? '-',
    model: raw.model || '-',
    serialNumber: raw.serialNumber || '-',
    location: raw.location || '-',
    status: mapOperationalStatus(opStatus, raw.calibrationStatus),
    calibrationStatus: calStatus,
    lastCalibrationDate: raw.lastCalibrationDate || undefined,
    nextCalibrationDate:
      raw.nextCalibrationDueDate ?? raw.nextCalibrationDate ?? undefined,
    purchaseDate: raw.purchaseDate || '',
    warrantyExpiry: raw.warrantyExpiry || undefined,
    notes: raw.notes || undefined,
  };
}

function mapCalibration(raw: RawCalibration): CalibrationRecord {
  const result =
    raw.result === 'fail' || raw.result === 'conditional' ? raw.result : 'pass';
  return {
    id: String(raw.id),
    equipmentId: String(raw.equipmentId),
    equipmentName: raw.equipmentName || `Equipment #${raw.equipmentId}`,
    calibrationDate: raw.calibrationDate || '',
    nextDueDate: raw.nextDueDate || '',
    performedBy: raw.performedBy || '-',
    certificateNumber: raw.certificateNumber || undefined,
    result,
    notes: raw.notes || undefined,
    status: mapCalibrationStatus(raw.status),
  };
}

function mapMaintenance(raw: RawMaintenance): MaintenanceRecord {
  const mType = raw.maintenance_type ?? raw.maintenanceType;
  const maintenanceType =
    mType === 'corrective' || mType === 'emergency' ? mType : 'preventive';
  const statusVal = raw.status;
  const status =
    statusVal === 'in_progress' || statusVal === 'completed'
      ? statusVal
      : 'scheduled';

  return {
    id: String(raw.id),
    equipmentId: String(raw.equipment_id ?? raw.equipmentId ?? ''),
    equipmentName:
      raw.equipment?.name ??
      raw.equipmentName ??
      `Equipment #${raw.equipment_id ?? raw.equipmentId ?? ''}`,
    maintenanceType,
    description: raw.description || '',
    performedBy: raw.performed_by ?? raw.performedBy ?? '-',
    performedAt:
      raw.performed_at ?? raw.performedAt ?? raw.scheduled_date ?? '',
    cost: raw.cost !== null && raw.cost !== undefined ? Number(raw.cost) : undefined,
    nextScheduled: raw.next_scheduled || undefined,
    status,
  };
}

function toBackendStatus(status?: EquipmentStatus | string): string | undefined {
  if (!status) return undefined;
  if (status === 'operational') return 'available';
  if (status === 'maintenance') return 'under_maintenance';
  if (status === 'out_of_service') return 'out_of_service';
  return undefined;
}

export const equipmentService = {
  getAll: async (
    params?: EquipmentQueryParams
  ): Promise<PaginatedResponse<Equipment>> => {
    const res = await api.get<PaginatedResponse<RawEquipment>>('/equipment', {
      params: {
        search: params?.search,
        status: toBackendStatus(params?.status),
        calibration_status:
          params?.status === 'calibration_due' ? 'due_soon' : undefined,
        page: params?.page,
        per_page: params?.perPage,
      },
    });
    const mapped = (res.data.data ?? []).map(mapEquipment);
    const filtered =
      params?.category && params.category !== 'all'
        ? mapped.filter(
            (e) => e.category.toLowerCase() === params.category!.toLowerCase()
          )
        : mapped;
    return {
      ...res.data,
      data: filtered,
    };
  },

  getById: async (id: string): Promise<Equipment> => {
    const res = await api.get<ApiResponse<RawEquipment>>(`/equipment/${id}`);
    return mapEquipment(res.data.data);
  },

  create: async (data: Partial<Equipment>): Promise<Equipment> => {
    let categoryId = 1;
    try {
      const masterRes = await api.get<
        ApiResponse<{
          equipmentCategories?: { id: number; name: string }[];
        }>
      >('/master-data');
      const categories = masterRes.data.data?.equipmentCategories ?? [];
      const matched = categories.find(
        (c) =>
          data.category &&
          c.name.toLowerCase().includes(data.category.toLowerCase())
      );
      if (matched) {
        categoryId = matched.id;
      } else if (categories.length > 0) {
        categoryId = categories[0].id;
      }
    } catch {
      // Fallback to default category id 1
    }

    const res = await api.post<ApiResponse<RawEquipment>>('/equipment', {
      equipment_category_id: categoryId,
      name: data.name,
      manufacturer: data.manufacturer || '-',
      model: data.model || '-',
      serial_number: data.serialNumber,
      location: data.location,
      purchase_date: data.purchaseDate,
      warranty_expiry: data.warrantyExpiry || null,
      status: toBackendStatus(data.status) || 'available',
      calibration_status: data.calibrationStatus || 'valid',
      notes: data.notes || null,
    });
    return mapEquipment(res.data.data);
  },

  update: async (id: string, data: Partial<Equipment>): Promise<Equipment> => {
    const res = await api.put<ApiResponse<RawEquipment>>(`/equipment/${id}`, {
      name: data.name,
      location: data.location,
      status: toBackendStatus(data.status),
      calibration_status: data.calibrationStatus,
      notes: data.notes,
    });
    return mapEquipment(res.data.data);
  },

  getCalibrations: async (equipmentId?: string): Promise<CalibrationRecord[]> => {
    const res = await api.get<ApiResponse<RawCalibration[]>>('/calibrations', {
      params: {
        equipment_id: equipmentId,
        per_page: 100,
      },
    });
    return (res.data.data ?? []).map(mapCalibration);
  },

  createCalibration: async (data: {
    equipmentId: string;
    calibrationDate: string;
    nextDueDate: string;
    performedBy: string;
    certificateNumber?: string;
    result: 'pass' | 'fail' | 'conditional';
    notes?: string;
  }): Promise<CalibrationRecord> => {
    const res = await api.post<ApiResponse<RawCalibration>>('/calibrations', {
      equipment_id: Number(data.equipmentId),
      calibration_date: data.calibrationDate,
      next_due_date: data.nextDueDate,
      performed_by: data.performedBy,
      certificate_number: data.certificateNumber || null,
      result: data.result,
      notes: data.notes || null,
    });
    return mapCalibration(res.data.data);
  },

  getMaintenance: async (equipmentId?: string): Promise<MaintenanceRecord[]> => {
    const res = await api.get<ApiResponse<RawMaintenance[]>>('/maintenance', {
      params: {
        equipment_id: equipmentId,
        per_page: 100,
      },
    });
    return (res.data.data ?? []).map(mapMaintenance);
  },

  createMaintenance: async (data: {
    equipmentId: string;
    maintenanceType: 'preventive' | 'corrective' | 'emergency';
    description: string;
    performedBy: string;
    performedAt?: string;
    cost?: number;
    status: 'scheduled' | 'in_progress' | 'completed';
  }): Promise<MaintenanceRecord> => {
    const res = await api.post<ApiResponse<RawMaintenance>>('/maintenance', {
      equipment_id: Number(data.equipmentId),
      maintenance_type: data.maintenanceType,
      description: data.description,
      performed_by: data.performedBy,
      performed_at: data.performedAt || null,
      cost: data.cost ?? null,
      status: data.status,
    });
    return mapMaintenance(res.data.data);
  },

  getUsageHistory: async (equipmentId: string): Promise<EquipmentUsageLog[]> => {
    const res = await api.get<ApiResponse<RawUsage[]>>(
      `/equipment/${equipmentId}/usage`
    );
    return (res.data.data ?? []).map((u) => ({
      id: String(u.id),
      date: u.used_at || '',
      analyst: u.user?.name || '-',
      sampleCode: u.sample?.sample_code || '-',
      purpose: u.purpose || '-',
    }));
  },
};

export default equipmentService;
