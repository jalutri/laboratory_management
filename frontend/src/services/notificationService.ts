import api from './api';
import type { ApiResponse, Notification } from '@/types';

export const notificationService = {
  getAll: () => api.get<ApiResponse<Notification[]>>('/notifications'),

  markAsRead: (id: string) =>
    api.patch<ApiResponse<Notification>>(`/notifications/${id}/read`),

  markAllAsRead: () =>
    api.post<ApiResponse<null>>('/notifications/mark-all-read'),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/notifications/${id}`),
};

export default notificationService;
