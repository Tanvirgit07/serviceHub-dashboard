import { api } from "@/lib/apiClient";

export type ApiBusinessStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
export type ApiDocType = "TRADE_LICENSE" | "NID" | "TIN" | "OTHER";
export type ApiTone = "INFO" | "SUCCESS" | "WARNING" | "DANGER";

export interface ApiBusinessRow {
  id: string; businessName: string; status: ApiBusinessStatus; city: string | null; address: string; phone: string; logoUrl: string | null;
  category: { id: string; name: string; slug: string } | null; employees: number | null; verifiedAt: string | null; createdAt: string;
  owner: { id: string; name: string; email: string; phone: string | null; avatarUrl: string | null };
  servicesCount: number; documentsCount: number; staffCount: number;
}
export interface ApiBusinessDocument {
  id: string; type: ApiDocType; fileName: string; fileUrl: string; mimeType: string | null; size: number;
  status: "PENDING" | "APPROVED" | "REJECTED"; uploadedAt: string;
}
export interface ApiBusinessDetail extends ApiBusinessRow {
  description: string; experienceYears: number | null; coverUrl: string | null; serviceAreas: string[]; isAcceptingOrders: boolean;
  adminNote: string; adminNoteUpdatedAt: string | null; documents: ApiBusinessDocument[];
  history: { id: string; title: string; by: string; note: string; tone: ApiTone; createdAt: string }[];
  services: { id: string; title: string; price: number; availability: string; createAt: string }[]; ordersCount: number;
}
export interface ApiVerification extends ApiBusinessRow {
  documents: { id: string; type: ApiDocType; fileName: string; size: number; status: "PENDING" | "APPROVED" | "REJECTED" }[];
  submittedAt: string; attempt: number;
  lastDecision: { title: string; note: string; tone: ApiTone; at: string; by: string } | null;
}
export type VerificationCounts = Partial<Record<ApiBusinessStatus, number>>;
export type DecisionAction = "verify" | "reactivate" | "reject" | "suspend";
export interface DecisionResult { id: string; name: string; ownerId: string; before: string; after: string }

const PAGE = 100;

export const businessesApi = {
  /** Load every business (100 per request) because the page filters locally. */
  async listAll(): Promise<ApiBusinessRow[]> {
    const out: ApiBusinessRow[] = [];
    for (let page = 1; page < 50; page++) {
      const r = await api.list<ApiBusinessRow>("/admin/businesses", { page, limit: PAGE });
      out.push(...r.data);
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return out;
  },
  get: (id: string) => api.get<ApiBusinessDetail>(`/admin/businesses/${id}`),
  decide: (id: string, action: DecisionAction, note?: string) => api.post<DecisionResult>(`/admin/businesses/${id}/${action}`, note ? { note } : {}),
  saveNote: (id: string, note: string) => api.put<{ note: string; updatedAt: string }>(`/admin/businesses/${id}/notes`, { note }),
  async listVerifications(status: ApiBusinessStatus): Promise<{ rows: ApiVerification[]; counts: VerificationCounts }> {
    const rows: ApiVerification[] = [];
    let counts: VerificationCounts = {};
    for (let page = 1; page < 50; page++) {
      const r = await api.list<ApiVerification>("/admin/verifications", { status, page, limit: PAGE });
      rows.push(...r.data);
      if (page === 1) counts = r.meta?.counts ?? {};
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return { rows, counts };
  },
};
