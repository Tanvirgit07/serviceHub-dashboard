"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_REVIEWS } from "@/lib/backend";
import { ApiError } from "@/lib/apiClient";
import { errorMessage } from "../customers/hooks";
import { reviewsApi, type PageQuery, type ReviewsFilter, type ReviewSettings } from "./api";

const on = USE_BACKEND_REVIEWS;
const noAccess = "No access — your role does not allow this action.";
const failure = (e: unknown) => (e instanceof ApiError && e.status === 403 ? noAccess : errorMessage(e));

export const useAdminReviews = (q: ReviewsFilter & PageQuery) => useQuery({ queryKey: ["admin", "reviews", "list", q], queryFn: () => reviewsApi.list(q), enabled: on, placeholderData: keepPreviousData });
export const useAdminReview = (id: string | null) => useQuery({ queryKey: ["admin", "reviews", "detail", id], queryFn: () => reviewsApi.get(id!), enabled: on && !!id });
/** Needs the Settings permission; a 403 just means "read-only". */
export const useReviewSettings = () => useQuery({ queryKey: ["admin", "settings", "reviews"], queryFn: reviewsApi.getSettings, enabled: on, retry: false });

export function useRefreshReviews() {
  const qc = useQueryClient();
  return () => { qc.invalidateQueries({ queryKey: ["admin", "reviews"] }); qc.invalidateQueries({ queryKey: ["admin", "audit"] }); };
}

function useReviewMutation<V, R>(fn: (v: V) => Promise<R>, success: string) {
  const refresh = useRefreshReviews();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => { refresh(); toast.success(success); },
    onError: (e) => { refresh(); toast.error(failure(e)); },
  });
}

export const useHideReview = () => useReviewMutation((v: { id: string; reason: string }) => reviewsApi.hide(v.id, v.reason), "Review hidden");
export const useShowReview = () => useReviewMutation((id: string) => reviewsApi.show(id), "Review is public again");
export const useDismissReport = () => useReviewMutation((v: { id: string; note?: string }) => reviewsApi.dismissReport(v.id, v.note), "Report dismissed");

/** Bulk hide: loops `hide` per review (no bulk endpoint) and reports a summary. */
export function useBulkHide() {
  const refresh = useRefreshReviews();
  return useMutation({
    mutationFn: async (v: { ids: string[]; reason: string }) => {
      let ok = 0; const errors: string[] = [];
      for (const id of v.ids) {
        try { await reviewsApi.hide(id, v.reason); ok++; } catch (e) { errors.push(failure(e)); }
      }
      return { ok, failed: errors.length, firstError: errors[0] };
    },
    onSuccess: (r) => {
      refresh();
      if (r.failed === 0) toast.success(`${r.ok} review${r.ok === 1 ? "" : "s"} hidden`);
      else toast.error(`${r.ok} hidden, ${r.failed} failed${r.firstError ? ` — ${r.firstError}` : ""}`);
    },
    onError: (e) => toast.error(failure(e)),
  });
}

export function useSaveReviewSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (d: Partial<ReviewSettings>) => reviewsApi.updateSettings(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "settings"] });
      qc.invalidateQueries({ queryKey: ["admin", "reviews"] });
      qc.invalidateQueries({ queryKey: ["admin", "audit"] });
      toast.success("Review settings saved");
    },
    onError: (e) => toast.error(failure(e)),
  });
}
