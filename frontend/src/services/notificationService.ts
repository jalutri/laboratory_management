import api from './api';
import type { ApiResponse, Notification, NotificationType, UserRole } from '@/types';

export interface SendNotificationPayload {
  target_type: 'all' | 'roles' | 'users';
  roles?: UserRole[];
  user_ids?: number[];
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
}

export const notificationService = {
  getAll: async (): Promise<Notification[]> => {
    const res = await api.get<ApiResponse<Notification[]>>('/notifications');
    return res.data.data ?? [];
  },

  send: async (payload: SendNotificationPayload): Promise<{ recipientCount: number }> => {
    const res = await api.post<ApiResponse<{ recipientCount: number }>>(
      '/notifications/send',
      payload
    );
    return res.data.data;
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
