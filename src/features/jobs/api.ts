import { api } from "@/lib/apiClient";

export type AdminJobStatus = "OPEN" | "CLOSED" | "PAUSED" | "MODERATED";

export interface AdminJobPost {
  id: string;
  businessId: string;
  title: string;
  role: string;
  skills: string[];
  description: string;
  requirements: string;
  workAreas: string[];
  payType: string;
  payAmount: number;
  openings: number;
  filledCount: number;
  remainingOpenings: number;
  status: AdminJobStatus;
  moderationNote: string | null;
  applicationsCount?: number;
  createdAt: string;
  business?: {
    id: string;
    businessName: string;
    logoUrl: string | null;
    city: string | null;
  };
}

export const adminJobsApi = {
  list: async (status?: string): Promise<AdminJobPost[]> => {
    const r = await api.list<AdminJobPost>("/admin/jobs", {
      ...(status && status !== "ALL" ? { status } : {}),
      limit: 50,
    });
    return r.data;
  },
  moderate: (id: string, data: { status: "OPEN" | "MODERATED"; moderationNote?: string }) =>
    api.patch<AdminJobPost>(`/admin/jobs/${id}/moderate`, data),
};
