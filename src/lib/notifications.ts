/**
 * Notifications API client.
 */

import { api } from "./api";

export interface AppNotification {
  id: string; // recipient id (used for read/dismiss)
  title?: string;
  message?: string;
  type?: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface MyNotifications {
  notifications: AppNotification[];
  unreadCount: number;
}

export async function getMyNotifications(limit = 20): Promise<MyNotifications> {
  const res = await api.get<MyNotifications>(
    "/notifications/my",
    { limit },
    { cache: "no-store" },
  );
  const data = res.data as MyNotifications;
  return {
    notifications: data?.notifications ?? [],
    unreadCount: data?.unreadCount ?? 0,
  };
}

export async function getUnreadCount(): Promise<number> {
  const res = await api.get<{ unreadCount: number }>(
    "/notifications/unread-count",
    undefined,
    { cache: "no-store" },
  );
  return res.data?.unreadCount ?? 0;
}

export async function markNotificationRead(id: string): Promise<void> {
  await api.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.patch("/notifications/read-all");
}

export async function dismissNotification(id: string): Promise<void> {
  await api.delete(`/notifications/${id}/dismiss`);
}

export async function clearAllNotifications(): Promise<void> {
  await api.delete("/notifications/clear-all");
}
