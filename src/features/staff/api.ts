import { api, apiRequest } from "@/lib/apiClient";
import type { ApiStaff } from "./adapter";

const PAGE = 100;
const MAX_PAGES = 5; // cap at 500 rows — the DataTable filters/sorts client-side

export const staffApi = {
  /** Loads every page (up to the cap) so the existing client-side DataTable keeps working. */
  async listAll(): Promise<ApiStaff[]> {
    const rows: ApiStaff[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const { data, meta } = await apiRequest<ApiStaff[]>("/admin/staff", { query: { page, limit: PAGE, sortBy: "createdAt", sortOrder: "asc" } });
      rows.push(...data);
      if (!meta || page >= meta.totalPages) break;
    }
    return rows;
  },
  invite: (dto: { name: string; email: string; roleId: string }) => api.post<{ staff: ApiStaff; inviteToken?: string }>("/admin/staff", dto),
  update: (id: string, dto: { name?: string; roleId?: string; status?: "ACTIVE" | "INACTIVE" }) => api.patch<{ id: string }>(`/admin/staff/${id}`, dto),
  resendInvite: (id: string) => api.post<{ staff: ApiStaff; inviteToken?: string }>(`/admin/staff/${id}/resend-invite`),
  remove: (id: string) => api.delete<null>(`/admin/staff/${id}`),
};
