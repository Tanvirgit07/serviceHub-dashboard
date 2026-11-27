import { api, type ApiResult } from "@/lib/apiClient";

export type Interval = "MONTHLY" | "YEARLY";
export type SubStatus = "TRIALING" | "ACTIVE" | "EXPIRED" | "CANCELLED";
export interface AdminPlan {
  id: string; key: string; name: string; description: string; monthlyPrice: number; yearlyPrice: number; commissionDiscount: number; maxServices: number; maxStaff: number;
  features: string[]; trialDays: number; isActive: boolean; isPopular: boolean; isDefault: boolean; subscribers: number;
}
export type PlanInput = Omit<AdminPlan, "id" | "key" | "subscribers" | "isDefault"> & { isDefault?: boolean };
export interface AdminSubscription {
  id: string; number: string; status: SubStatus; live: boolean; interval: Interval; startedAt: string; currentPeriodStart: string; currentPeriodEnd: string; trialEndsAt: string | null;
  cancelAtPeriodEnd: boolean; cancelledAt: string | null; cancelReason: string | null; plan: { id: string; name: string; key: string }; pendingPlan: { id: string; name: string } | null;
  provider: { id: string; name: string; email: string }; mrr: number;
}
export interface Overview {
  counts: Record<SubStatus, number>; totalProviders: number;
  stats: { mrr: number; active: number; trialing: number; churnRate: number; churned30d: number };
  trend: { month: string; label: string; revenue: number; invoices: number }[];
}
export interface SubsMeta extends Overview { page: number; limit: number; total: number; totalPages: number }
export interface AdminInvoice {
  id: string; number: string; planName: string; interval: Interval; amount: number; credit: number; currency: string; status: "PAID" | "PENDING" | "FAILED" | "VOID";
  periodStart: string; periodEnd: string; paidAt: string | null; reference: string | null; createdAt: string; provider: { id: string; name: string }; subscription: string;
}
export interface SubsFilter { status?: string; planId?: string; search?: string; sort?: string }
export interface PageQuery { page: number; limit: number }

export const subscriptionsAdminApi = {
  plans: () => api.get<AdminPlan[]>("/admin/plans"),
  createPlan: (d: PlanInput) => api.post<AdminPlan>("/admin/plans", d),
  updatePlan: (id: string, d: Partial<PlanInput>) => api.patch<AdminPlan>(`/admin/plans/${id}`, d),
  list: (q: SubsFilter & PageQuery) => api.list<AdminSubscription>("/admin/subscriptions", { ...q }) as Promise<ApiResult<AdminSubscription[]> & { meta: SubsMeta }>,
  change: (ref: string, d: { planId: string; interval?: Interval; reason: string }) => api.patch<AdminSubscription>(`/admin/subscriptions/${ref}`, d),
  cancel: (ref: string, d: { reason: string; immediately?: boolean }) => api.post<AdminSubscription>(`/admin/subscriptions/${ref}/cancel`, d),
  reactivate: (ref: string, d: { reason: string }) => api.post<AdminSubscription>(`/admin/subscriptions/${ref}/reactivate`, d),
  invoices: (q: { status?: string; page: number; limit: number }) => api.list<AdminInvoice>("/admin/subscription-invoices", { ...q }) as Promise<ApiResult<AdminInvoice[]> & { meta: { page: number; limit: number; total: number; totalPages: number; pending: number } }>,
  markPaid: (id: string, reference: string) => api.post<AdminInvoice>(`/admin/subscription-invoices/${id}/mark-paid`, { reference }),
  voidInvoice: (id: string, reason: string) => api.post<AdminInvoice>(`/admin/subscription-invoices/${id}/void`, { reason }),
};
