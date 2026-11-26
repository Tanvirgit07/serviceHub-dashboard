import { api } from "@/lib/apiClient";

export type ApiUserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export interface ApiCustomer {
  id: string; name: string; email: string; phone: string | null; avatarUrl: string | null; city: string | null;
  status: ApiUserStatus; ordersCount: number; totalSpent: number; createdAt: string; lastActiveAt: string | null;
}
export interface ApiCustomerDetail extends ApiCustomer {
  addresses: { id: string; label: string; line1: string; area: string | null; city: string; isDefault: boolean }[];
  recentOrders: { id: string; status: string; createdAt: string; service: { id: string; title: string; price: number | string } }[];
}

const PAGE = 100;
const CAP = 1000;

export const customersApi = {
  /** The shared DataTable filters/sorts/pages locally, so we load every row (100 per request, capped at 1000). */
  async listAll(): Promise<ApiCustomer[]> {
    const out: ApiCustomer[] = [];
    for (let page = 1; out.length < CAP; page++) {
      const r = await api.list<ApiCustomer>("/admin/customers", { page, limit: PAGE, sortBy: "createdAt", sortOrder: "desc" });
      out.push(...r.data);
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return out;
  },
  get: (id: string) => api.get<ApiCustomerDetail>(`/admin/customers/${id}`),
  setStatus: (id: string, status: ApiUserStatus, reason?: string) => api.patch(`/admin/customers/${id}/status`, { status, reason: reason || undefined }),
  bulkStatus: (ids: string[], status: ApiUserStatus, reason?: string) => api.patch<{ updated: number; skipped: number }>("/admin/customers/bulk-status", { ids, status, reason: reason || undefined }),
  remove: (id: string, reason?: string) => api.delete(`/admin/customers/${id}`, { reason: reason || undefined }),
  exportCsv: () => api.text("/admin/customers/export"),
};
