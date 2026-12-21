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

export interface ApiTestCategory {
  id: number;
  code: string;
  name: string;
}

export interface ApiTestMethod {
  id: number;
  code: string;
  name: string;
  standard_reference?: string | null;
}

export interface ApiTestParameter {
  id: number;
  test_category_id: number;
  test_method_id: number | null;
  code: string;
  name: string;
  unit: string;
  data_type: 'numeric' | 'qualitative';
  requires_calibrated_equipment: boolean;
  category?: ApiTestCategory;
  method?: ApiTestMethod;
}

export interface ApiEquipmentCategory {
  id: number;
  code: string;
  name: string;
}

export interface MasterDataBundle {
  materialTypes: ApiMaterialType[];
  products: ApiProduct[];
  suppliers: ApiSupplier[];
  units: ApiUnit[];
  equipmentCategories?: ApiEquipmentCategory[];
  testCategories?: ApiTestCategory[];
  testMethods?: ApiTestMethod[];
  testParameters?: ApiTestParameter[];
}

export const masterDataService = {
  getBundle: () => api.get<ApiResponse<MasterDataBundle>>('/master-data'),
};

export default masterDataService;
