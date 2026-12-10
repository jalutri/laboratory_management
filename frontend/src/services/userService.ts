import api from './api';
import type {
  ApiResponse,
  PaginatedResponse,
  Role,
  User,
  UserRole,
} from '@/types';

export interface UserQueryParams {
  search?: string;
  role?: UserRole;
  isActive?: boolean;
  page?: number;
  perPage?: number;
}

export const userService = {
  getAll: (params?: UserQueryParams) =>
    api.get<PaginatedResponse<User>>('/users', { params }),

  getById: (id: string) => api.get<ApiResponse<User>>(`/users/${id}`),

  create: (data: Partial<User> & { password?: string }) =>
    api.post<ApiResponse<User>>('/users', data),

  update: (id: string, data: Partial<User>) =>
    api.put<ApiResponse<User>>(`/users/${id}`, data),

  toggleActive: (id: string) =>
    api.patch<ApiResponse<User>>(`/users/${id}/toggle-active`),

  delete: (id: string) => api.delete<ApiResponse<null>>(`/users/${id}`),

  getRoles: () => api.get<ApiResponse<Role[]>>('/roles'),

  updateRolePermissions: (roleId: string, permissionIds: string[]) =>
    api.put<ApiResponse<Role>>(`/roles/${roleId}/permissions`, {
      permissionIds,
    }),
};

export default userService;
