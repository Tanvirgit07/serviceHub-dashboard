import { api } from "@/lib/apiClient";

export type ApiAuditCategory = "USER" | "BUSINESS" | "SERVICE" | "ORDER" | "FINANCE" | "SETTINGS" | "AUTH" | "OTHER";

export interface ApiAuditLog {
  id: string; actorId: string | null; actorName: string; actorRole: string; action: string; summary: string; category: ApiAuditCategory;
  entityType: string; entityId: string | null; entityLabel: string | null; ip: string | null; userAgent: string | null; createdAt: string;
}
export interface ApiAuditLogDetail extends ApiAuditLog {
  before: Record<string, unknown> | null; after: Record<string, unknown> | null; metadata: Record<string, unknown> | null;
}

const PAGE = 100;
const CAP = 1000;

export const auditApi = {
  /** Newest 1000 events (100 per request) because the shared DataTable filters local rows. */
  async listAll(): Promise<ApiAuditLog[]> {
    const out: ApiAuditLog[] = [];
    for (let page = 1; out.length < CAP; page++) {
      const r = await api.list<ApiAuditLog>("/admin/audit-logs", { page, limit: PAGE, sortBy: "createdAt", sortOrder: "desc" });
      out.push(...r.data);
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return out;
  },
  get: (id: string) => api.get<ApiAuditLogDetail>(`/admin/audit-logs/${id}`),
  exportCsv: () => api.text("/admin/audit-logs/export"),
};
