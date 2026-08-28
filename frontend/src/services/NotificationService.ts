import { apiClient } from "./api";
import { AppNotification } from "../types";

export const NotificationService = {
  async getNotifications(): Promise<{ notifications: AppNotification[]; unread_count: number }> {
    const res = await apiClient.get<{ success: boolean; notifications: AppNotification[]; unread_count: number }>("/notifications");
    return {
      notifications: res.notifications || [],
      unread_count: res.unread_count || 0,
    };
  },

  async markAsRead(id: string): Promise<void> {
    await apiClient.put(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await apiClient.put("/notifications/read-all");
  },
};