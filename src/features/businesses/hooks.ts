"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_BUSINESSES } from "@/lib/backend";
import { errorMessage } from "../customers/hooks";
import { businessesApi, type ApiBusinessStatus, type DecisionAction } from "./api";

export const useBusinesses = () => useQuery({ queryKey: ["admin", "businesses", "list"], queryFn: businessesApi.listAll, enabled: USE_BACKEND_BUSINESSES });
export const useBusiness = (id: string) => useQuery({ queryKey: ["admin", "businesses", "detail", id], queryFn: () => businessesApi.get(id), enabled: USE_BACKEND_BUSINESSES });
export const useVerifications = (status: ApiBusinessStatus) =>
  useQuery({ queryKey: ["admin", "verifications", status], queryFn: () => businessesApi.listVerifications(status), enabled: USE_BACKEND_BUSINESSES });

const SUCCESS: Record<DecisionAction, string> = { verify: "Business verified", reactivate: "Business reactivated", reject: "Business rejected", suspend: "Business suspended" };

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["admin", "businesses"] });
    qc.invalidateQueries({ queryKey: ["admin", "verifications"] });
    qc.invalidateQueries({ queryKey: ["admin", "audit"] });
  };
}

export function useBusinessDecision() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (v: { id: string; action: DecisionAction; note?: string }) => businessesApi.decide(v.id, v.action, v.note),
    onSuccess: (_r, v) => { refresh(); toast.success(SUCCESS[v.action]); },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useSaveBusinessNote() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (v: { id: string; note: string }) => businessesApi.saveNote(v.id, v.note),
    onSuccess: () => { refresh(); toast.success("Review notes saved"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
}
