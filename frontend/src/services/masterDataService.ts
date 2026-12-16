import api from './api';
import type { ApiResponse } from '@/types';

export interface ApiMaterialType {
  id: number;
  code: string;
  name: string;
  description?: string | null;
}

export interface ApiProduct {
  id: number;
  code: string;
  name: string;
  material_type_id: number;
  scientific_name?: string | null;
  material_type?: ApiMaterialType;
}

export interface ApiSupplier {
  id: number;
  code: string;
  name: string;
  contact_person?: string | null;
}

export interface ApiUnit {
  id: number;
  code: string;
  name: string;
  symbol: string;
  category: string;
}

export interface MasterDataBundle {
  materialTypes: ApiMaterialType[];
  products: ApiProduct[];
  suppliers: ApiSupplier[];
  units: ApiUnit[];
}

export const masterDataService = {
  getBundle: () => api.get<ApiResponse<MasterDataBundle>>('/master-data'),
};

export default masterDataService;
