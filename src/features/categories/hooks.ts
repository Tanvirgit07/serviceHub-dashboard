"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_CATEGORIES } from "@/lib/backend";
import { errorMessage } from "../customers/hooks";
import { categoriesApi, type CategoryInput } from "./api";

const KEY = ["admin", "categories"] as const;
const REQ_KEY = ["admin", "category-requests"] as const;

export const useCategories = () => useQuery({ queryKey: KEY, queryFn: categoriesApi.listAll, enabled: USE_BACKEND_CATEGORIES });
export const useCategoryRequests = () => useQuery({ queryKey: REQ_KEY, queryFn: categoriesApi.listRequests, enabled: USE_BACKEND_CATEGORIES });

/** One helper so every mutation refreshes the list + audit trail and reports errors the same way. */
function useCategoryMutation<V, R = unknown>(fn: (v: V) => Promise<R>, success: string | ((v: V, r: R) => string), alsoRequests = false) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ["admin", "audit"] });
      if (alsoRequests) qc.invalidateQueries({ queryKey: REQ_KEY });
      toast.success(typeof success === "function" ? success(v, r) : success);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export const useCreateCategory = () => useCategoryMutation((v: CategoryInput) => categoriesApi.create(v), "Category created");
export const useUpdateCategory = () => useCategoryMutation((v: { id: string; data: Partial<CategoryInput> }) => categoriesApi.update(v.id, v.data), "Category updated");
export const useSetCategoryStatus = () =>
  useCategoryMutation((v: { id: string; status: "ACTIVE" | "INACTIVE"; force?: boolean }) => categoriesApi.setStatus(v.id, v.status, v.force), (v) => (v.status === "ACTIVE" ? "Category enabled" : "Category disabled"));
export const useDeleteCategory = () => useCategoryMutation((id: string) => categoriesApi.remove(id), "Category deleted");
export const useReorderCategories = () => useCategoryMutation((ids: string[]) => categoriesApi.reorder(ids), "Order saved");
export const useAddSub = () => useCategoryMutation((v: { id: string; name: string }) => categoriesApi.addSub(v.id, v.name), "Sub-category added");
export const useRenameSub = () => useCategoryMutation((v: { id: string; subId: string; name: string }) => categoriesApi.renameSub(v.id, v.subId, v.name), "Sub-category renamed");
export const useRemoveSub = () => useCategoryMutation((v: { id: string; subId: string }) => categoriesApi.removeSub(v.id, v.subId), "Sub-category removed");
export const useReviewRequest = () =>
  useCategoryMutation((v: { id: string; decision: "approve" | "reject"; note?: string }) => categoriesApi.reviewRequest(v.id, { decision: v.decision, ...(v.note ? { note: v.note } : {}) }), (v) => (v.decision === "approve" ? "Approved — the category is now live" : "Request rejected"), true);
