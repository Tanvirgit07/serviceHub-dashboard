import { api } from "@/lib/apiClient";
import type { ApiUserStatus } from "../customers/api";

export interface ApiProvider {
  id: string; name: string; email: string; phone: string | null; avatarUrl: string | null; status: ApiUserStatus;
  businessName: string | null; businessAddress: string | null; servicesCount: number; ordersCount: number;
  createdAt: string; lastActiveAt: string | null;
}
export interface ApiProviderDetail extends ApiProvider {
  businessProfile: { id: string; businessName: string; description: string | null; phone: string; address: string } | null;
  services: { id: string; title: string; price: number | string; availability: boolean; createdAt: string; ordersCount: number }[];
}

const PAGE = 100;
const CAP = 1000;

export const providersApi = {
  /** Loads every provider (100 per request, capped at 1000) because the shared DataTable works on local rows. */
  async listAll(): Promise<ApiProvider[]> {
    const out: ApiProvider[] = [];
    for (let page = 1; out.length < CAP; page++) {
      const r = await api.list<ApiProvider>("/admin/providers", { page, limit: PAGE, sortBy: "createdAt", sortOrder: "desc" });
      out.push(...r.data);
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return out;
  },
  get: (id: string) => api.get<ApiProviderDetail>(`/admin/providers/${id}`),
  setStatus: (id: string, status: ApiUserStatus, reason?: string) => api.patch(`/admin/providers/${id}/status`, { status, reason: reason || undefined }),
};
