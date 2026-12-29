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
  phone?: string | null;
  email?: string | null;
  is_active?: boolean;
}

export interface ApiUnit {
  id: number;
  code: string;
  name: string;
  symbol: string;
  category: string;
  is_active?: boolean;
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

export interface ApiSpecification {
  id: number;
  test_parameter_id: number;
  material_type_id?: number | null;
  product_id?: number | null;
  min_value?: number | null;
  max_value?: number | null;
  expected_text?: string | null;
  standard_label: string;
  version: number;
  effective_from?: string | null;
  effective_to?: string | null;
  source_reference?: string | null;
  is_active: boolean;
  parameter?: ApiTestParameter;
  material_type?: ApiMaterialType | null;
  product?: ApiProduct | null;
}

export interface CreateSpecificationPayload {
  test_parameter_id: number;
  material_type_id?: number | null;
  product_id?: number | null;
  min_value?: number | null;
  max_value?: number | null;
  expected_text?: string | null;
  standard_label: string;
  effective_from: string;
  effective_to?: string | null;
  source_reference: string;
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
  specifications?: ApiSpecification[];
}

export const masterDataService = {
  getBundle: () => api.get<ApiResponse<MasterDataBundle>>('/master-data'),
  createSpecification: (data: CreateSpecificationPayload) =>
    api.post<ApiResponse<ApiSpecification>>('/master-data/specifications', data),
};

export default masterDataService;
