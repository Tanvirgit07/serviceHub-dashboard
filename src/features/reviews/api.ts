import { api, type ApiResult } from "@/lib/apiClient";

export type ReviewStatus = "VISIBLE" | "HIDDEN" | "FLAGGED";
export type ReviewSort = "newest" | "oldest" | "highest" | "lowest";
export type ReportStatus = "OPEN" | "DISMISSED" | "ACTIONED";

export interface ReviewSettings { editWindowDays: number; flaggedKeywords: string[]; autoFlag: boolean }
export interface ReviewsMeta {
  page: number; limit: number; total: number; totalPages: number;
  counts?: { all: number; VISIBLE: number; HIDDEN: number; FLAGGED: number; openReports: number };
  summary?: { ratingAvg: number; ratingCount: number; distribution: Record<string, number> };
  settings?: ReviewSettings;
}
export type ReviewsPage = { data: ApiAdminReview[]; meta?: ReviewsMeta };

export interface ApiAdminReview {
  id: string; rating: number; text: string | null; status: ReviewStatus; flaggedReason: string | null; hiddenReason: string | null; reportedReason: string | null;
  openReports: number; reportCount: number; createdAt: string; editedAt: string | null; deletedAt: string | null; moderatedAt: string | null;
  customer: { id: string; name: string; email: string; avatarUrl: string | null };
  service: { id: string; title: string };
  provider: { id: string; businessId: string | null; name: string };
  order: { id: string; number: string; status?: string; completedAt?: string | null };
  reply: { text: string; createdAt: string; updatedAt: string } | null;
}
export interface ApiReviewReport {
  id: string; reporterId: string; reporterName: string; reporterRole: string; reason: string; status: ReportStatus;
  decidedBy: string | null; decidedByName: string | null; decidedAt: string | null; decisionNote: string | null; createdAt: string;
}
export interface ApiAdminReviewDetail extends ApiAdminReview { reports: ApiReviewReport[] }

export interface ReviewsFilter { status?: string; reported?: boolean; rating?: number; search?: string; sort?: ReviewSort; serviceId?: string; providerId?: string }
export interface PageQuery { page: number; limit: number }

export const reviewsApi = {
  list: (q: ReviewsFilter & PageQuery) => api.list<ApiAdminReview>("/admin/reviews", { ...q }).then((r) => r as unknown as ReviewsPage & ApiResult<unknown>),
  get: (id: string) => api.get<ApiAdminReviewDetail>(`/admin/reviews/${id}`),
  hide: (id: string, reason: string) => api.patch<ApiAdminReviewDetail>(`/admin/reviews/${id}/hide`, { reason }),
  show: (id: string) => api.patch<ApiAdminReviewDetail>(`/admin/reviews/${id}/show`, {}),
  dismissReport: (id: string, note?: string) => api.patch<ApiAdminReviewDetail>(`/admin/reviews/${id}/dismiss-report`, note ? { note } : {}),
  getSettings: () => api.get<ReviewSettings>("/admin/settings/reviews"),
  updateSettings: (d: Partial<ReviewSettings>) => api.patch<ReviewSettings>("/admin/settings/reviews", d),
};
