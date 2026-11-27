import { api } from "@/lib/apiClient";

export type NotificationType = "BOOKING" | "PAYMENT" | "MESSAGE" | "REVIEW" | "REFUND" | "SYSTEM";
export interface AppNotification {
  id: string; type: NotificationType; title: string; body: string; href: string | null; event: string;
  read: boolean; readAt: string | null; createdAt: string;
}
export interface Meta { page: number; limit: number; total: number; totalPages: number; unread?: number }
export interface NotificationPage { items: AppNotification[]; meta: Meta }
export interface UnreadCounts { notifications: number; messages: number }
export type Audience = "ALL" | "CUSTOMERS" | "PROVIDERS" | "ADMINS";
export interface BroadcastInput { title: string; body: string; href?: string; audience: Audience; channels: ("in_app" | "email")[] }
export interface Broadcast { id: string; title: string; body: string; href: string | null; audience: Audience; channels: string[]; recipientCount: number; createdAt: string }

const fill = (m: Partial<Meta> | undefined, n: number): Meta => ({ page: 1, limit: n, total: n, totalPages: 1, ...m });

export const notificationsApi = {
  async list(q: { page?: number; limit?: number; type?: NotificationType; unread?: boolean }): Promise<NotificationPage> {
    const r = await api.list<AppNotification>("/me/notifications", q);
    const items = r.data ?? [];
    return { items, meta: fill(r.meta as Partial<Meta>, items.length) };
  },
  unread: () => api.get<UnreadCounts>("/me/notifications/unread-count"),
  read: (id: string) => api.patch<{ unread: number }>(`/me/notifications/${id}/read`),
  readAll: () => api.patch<{ updated: number; unread: number }>("/me/notifications/read-all"),
  remove: (id: string) => api.delete<null>(`/me/notifications/${id}`),
  broadcast: (data: BroadcastInput) => api.post<{ id: string; recipients: number; emailsQueued: number }>("/admin/notifications/broadcast", data),
  async broadcasts(page = 1): Promise<{ items: Broadcast[]; meta: Meta }> {
    const r = await api.list<Broadcast>("/admin/notifications/broadcasts", { page, limit: 10 });
    const items = r.data ?? [];
    return { items, meta: fill(r.meta as Partial<Meta>, items.length) };
  },
};
