import { api } from "@/lib/apiClient";

export interface ApiCategory {
  id: string; name: string; slug: string; description: string; image: string | null; status: "ACTIVE" | "INACTIVE";
  /** null = uses the platform default commission from Settings */
  commissionRate: number | null; sortOrder: number; servicesCount: number;
  subCategories: { id: string; name: string; description?: string; icon?: string | null; image?: string | null }[]; createdAt: string; updatedAt: string;
}
export interface ApiCategoryRequest {
  id: string; name: string; reason: string; status: "PENDING" | "APPROVED" | "REJECTED"; reviewNote: string | null; createdAt: string;
  image?: string | null; icon?: string | null;
  targetCategoryId?: string | null; targetCategory?: { id: string; name: string } | null;
  suggestedSubCategories?: string[]; suggestedItems?: { name: string; description?: string; icon?: string | null; image?: string | null }[] | null;
  provider: { id: string; name: string; email: string };
}
export interface CategoryInput {
  name: string; description: string; image: string | null; commissionRate: number | null;
  subCategories?: { name: string; icon?: string | null }[];
}

const PAGE = 100;

export const categoriesApi = {
  /** Categories are few — load all (100 per request) because the page filters locally. */
  async listAll(): Promise<ApiCategory[]> {
    const out: ApiCategory[] = [];
    for (let page = 1; page < 20; page++) {
      const r = await api.list<ApiCategory>("/admin/categories", { page, limit: PAGE });
      out.push(...r.data);
      if (!r.meta || page >= r.meta.totalPages) break;
    }
    return out;
  },
  create: (d: CategoryInput) => api.post<ApiCategory>("/admin/categories", d),
  update: (id: string, d: Partial<CategoryInput>) => api.patch<ApiCategory>(`/admin/categories/${id}`, d),
  setStatus: (id: string, status: "ACTIVE" | "INACTIVE", force?: boolean) => api.patch<ApiCategory>(`/admin/categories/${id}/status`, { status, force }),
  remove: (id: string) => api.delete(`/admin/categories/${id}`),
  reorder: (ids: string[]) => api.patch("/admin/categories/reorder", { ids }),
  uploadImage: (file: File) => api.upload<{ url: string }>("/admin/categories/image", "image", file),
  addSub: (id: string, name: string) => api.post(`/admin/categories/${id}/subcategories`, { name }),
  renameSub: (id: string, subId: string, name: string) => api.patch(`/admin/categories/${id}/subcategories/${subId}`, { name }),
  removeSub: (id: string, subId: string) => api.delete(`/admin/categories/${id}/subcategories/${subId}`),
  listRequests: () => api.list<ApiCategoryRequest>("/admin/category-requests", { status: "PENDING", limit: 50 }).then((r) => r.data),
  reviewRequest: (id: string, v: { decision: "approve" | "reject"; note?: string }) => api.patch(`/admin/category-requests/${id}`, v),
};
