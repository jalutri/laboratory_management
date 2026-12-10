import api from './api';
import type { ApiResponse, MasterDataItem } from '@/types';

export const masterDataService = {
  getAll: (category?: string) =>
    api.get<ApiResponse<MasterDataItem[]>>('/master-data', {
      params: { category },
    }),

  getById: (id: string) =>
    api.get<ApiResponse<MasterDataItem>>(`/master-data/${id}`),

  create: (data: Omit<MasterDataItem, 'id'>) =>
    api.post<ApiResponse<MasterDataItem>>('/master-data', data),

  update: (id: string, data: Partial<MasterDataItem>) =>
    api.put<ApiResponse<MasterDataItem>>(`/master-data/${id}`, data),

  delete: (id: string) => api.delete<ApiResponse<null>>(`/master-data/${id}`),
};

export default masterDataService;
