import api from './api';
import type { ApiResponse, Notification } from '@/types';

export const notificationService = {
  getAll: async (): Promise<Notification[]> => {
    const res = await api.get<ApiResponse<Notification[]>>('/notifications');
    return res.data.data ?? [];
  },

  markAsRead: async (id: string): Promise<Notification> => {
    const res = await api.patch<ApiResponse<Notification>>(`/notifications/${id}/read`);
    return res.data.data;
  },

  markAllAsRead: async (): Promise<void> => {
    await api.post<ApiResponse<null>>('/notifications/mark-all-read');
  },

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/notifications/${id}`),
};

export default notificationService;
