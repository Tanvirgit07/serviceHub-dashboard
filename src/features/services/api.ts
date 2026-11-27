import { api } from "@/lib/apiClient";

export type ApiServiceStatus = "DRAFT" | "PENDING_APPROVAL" | "PUBLISHED" | "SUSPENDED";
export type ApiFlagType = "REJECTED" | "CHANGES_REQUESTED" | "SUSPENDED" | "UNPUBLISHED";
export type ServiceAction = "approve" | "reject" | "request-changes" | "suspend" | "unpublish" | "reinstate";

export interface ApiAdminProvider {
  id: string; name: string; email: string; businessId: string | null; businessName: string | null; businessStatus: string | null; verified: boolean;
  logoUrl?: string | null; city?: string | null; phone?: string | null;
}
export interface ApiAdminServiceRow {
  id: string; title: string; excerpt: string; price: number; availability: boolean | string; duration: number | null; isFeatured: boolean;
  ratingAvg: number; ratingCount: number; ordersCount: number; image: string | null;
  category: { id: string; name: string; slug: string } | null; subCategory: { id: string; name: string } | null;
  status: ApiServiceStatus; flagType: ApiFlagType | null; flagReason: string | null; imagesCount: number; submittedAt: string | null; updatedAt: string; createdAt: string;
  provider: ApiAdminProvider;
}
export interface ApiServiceCheck { key: "price" | "duplicate" | "images" | "description"; label: string }
export interface ApiModerationNote { id: string; authorId: string | null; authorName: string; action: string; note: string; createdAt: string }
export interface ApiHighlight { id: string; type: "INCLUDED" | "EXCLUDED" | "FEATURE"; text: string }
export interface ApiServiceDetail {
  id: string; title: string; description: string; price: number; availability: boolean | string; duration: number | null;
  category: { id: string; name: string } | null; subCategory: { id: string; name: string } | null;
  status: ApiServiceStatus; flagReason: string | null; flagType: ApiFlagType | null; isFeatured: boolean;
  ratingAvg: number; ratingCount: number; ordersCount: number;
  images: { id: string; url: string; sortOrder: number }[]; highlights: ApiHighlight[];
  submittedAt: string | null; createAt: string; updatedAt: string;
  provider: ApiAdminProvider; notes: ApiModerationNote[]; checks: ApiServiceCheck[];
}
export interface ApiModerationItem extends ApiAdminServiceRow {
  description: string; images: { id: string; url: string }[]; highlights: { type: string; text: string }[]; checks: ApiServiceCheck[]; flagged: boolean;
}
export type ServiceCounts = Partial<Record<ApiServiceStatus, number>>;
export type ModerationTab = "pending" | "reported";

const PAGE = 100;

export const servicesApi = {
  /** Load every service (100 per request) because the page filters locally; counts come from meta. */
  async listAll(): Promise<{ rows: ApiAdminServiceRow[]; counts: ServiceCounts }> {
    const rows: ApiAdminServiceRow[] = [];
    let counts: ServiceCounts = {};
    for (let page = 1; page < 50; page++) {
      const r = await api.list<ApiAdminServiceRow>("/admin/services", { page, limit: PAGE });
      rows.push(...r.data);
      if (page === 1) counts = r.meta?.counts ?? {};
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return { rows, counts };
  },
  get: (id: string) => api.get<ApiServiceDetail>(`/admin/services/${id}`),
  act: (id: string, action: ServiceAction, reason?: string) => api.post<ApiServiceDetail>(`/admin/services/${id}/${action}`, reason ? { reason } : {}),
  feature: (id: string, featured: boolean) => api.post<ApiServiceDetail>(`/admin/services/${id}/feature`, { featured }),
  addNote: (id: string, note: string) => api.post<ApiModerationNote>(`/admin/services/${id}/notes`, { note }),
  async queue(tab: ModerationTab, flagged: boolean): Promise<{ rows: ApiModerationItem[]; counts: { pending: number; reported: number } }> {
    const rows: ApiModerationItem[] = [];
    let counts = { pending: 0, reported: 0 };
    for (let page = 1; page < 50; page++) {
      const r = await api.list<ApiModerationItem>("/admin/moderation/queue", { tab, flagged: flagged || undefined, page, limit: PAGE });
      rows.push(...r.data);
      if (page === 1) counts = { pending: r.meta?.counts?.pending ?? 0, reported: r.meta?.counts?.reported ?? 0 };
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return { rows, counts };
  },
};
