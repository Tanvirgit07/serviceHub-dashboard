import { api, type ApiResult } from "@/lib/apiClient";

export type ApiOrderStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type ApiPaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type OrderSort = "newest" | "oldest" | "scheduled_asc" | "scheduled_desc" | "total_desc" | "total_asc";

export interface ApiReschedule {
  id: string; status: "PENDING" | "APPROVED" | "REJECTED"; newScheduledAt: string; newEndsAt: string | null; newSlot: string | null;
  note: string | null; decidedAt: string | null; decisionNote: string | null; createdAt: string;
}
export interface ApiOrder {
  id: string; number: string; status: ApiOrderStatus; paymentStatus: ApiPaymentStatus; paymentMethod: "CARD" | "BKASH" | "NAGAD" | "CASH" | null;
  scheduledAt: string | null; endsAt: string | null; date: string | null; slot: string | null; durationMinutes: number | null;
  service: { id: string; title: string; staffCommissionPercent?: number; image: string | null; category: { id: string; name: string } | null };
  provider: { id: string; businessId: string | null; name: string; logoUrl: string | null; phone: string | null; city: string | null };
  customer: { id: string; name: string; email: string; phone: string | null };
  address: { label: string | null; line1: string | null; area: string | null; city: string | null } | null;
  notes: string | null; amount: number; platformFee: number; tax: number; travelFee: number; total: number;
  assignedStaff: { id: string; name: string; role: string | null } | null;
  assignedTeam?: { id: string; name: string; role: string | null; isLead: boolean }[];
  startedAt: string | null; completedAt: string | null; cancelledAt: string | null;
  cancelledBy: "CUSTOMER" | "PROVIDER" | "ADMIN" | "SYSTEM" | null; cancelReason: string | null; lateCancellation: boolean;
  pendingReschedule: ApiReschedule | null; createdAt: string; updatedAt: string;
}
export interface ApiOrderEvent {
  id: string; type: string; title: string | null; note: string | null; actor: { id: string; name: string; role: string } | null;
  fromStatus: ApiOrderStatus | null; toStatus: ApiOrderStatus | null; internal: boolean; createdAt: string;
}
export interface ApiStaffPayoutLine {
  id: string; staffId: string; staffName: string; staffRole: string;
  amount: number; status: "UNPAID" | "PAID"; note: string; paidAt: string | null;
}
export interface ApiOrderDetail extends ApiOrder { events: ApiOrderEvent[]; reschedules: ApiReschedule[]; staffPayouts?: ApiStaffPayoutLine[] }
export interface ApiBlockedDate { id: string; date: string; reason: string | null; createdAt: string }
export interface ApiCalendar { from: string; to: string; timezone: string; orders: ApiOrder[]; blockedDates?: ApiBlockedDate[] }
export interface ApiProviderOption { id: string; name: string; businessName: string | null; email: string }

export type OrderCounts = Partial<Record<ApiOrderStatus, number>>;
export interface OrdersQuery {
  page: number; limit: number; search?: string; status?: string; paymentStatus?: string; providerId?: string; from?: string; to?: string; sort?: OrderSort;
}

export const ordersApi = {
  list: (q: OrdersQuery): Promise<ApiResult<ApiOrder[]>> => api.list<ApiOrder>("/admin/orders", { ...q }),
  get: (id: string) => api.get<ApiOrderDetail>(`/admin/orders/${id}`),
  cancel: (id: string, reason: string) => api.post<ApiOrderDetail>(`/admin/orders/${id}/cancel`, { reason }),
  addNote: (id: string, note: string) => api.post<ApiOrderDetail>(`/admin/orders/${id}/note`, { note }),
  calendar: (q: { from: string; to: string; providerId?: string; status?: string }) => api.get<ApiCalendar>("/admin/bookings/calendar", q),
  providers: (search: string) => api.list<ApiProviderOption>("/admin/providers", { search: search || undefined, page: 1, limit: 20 }).then((r) => r.data),
};
