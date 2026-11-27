"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_SERVICES } from "@/lib/backend";
import { errorMessage } from "../customers/hooks";
import { servicesApi, type ModerationTab, type ServiceAction } from "./api";

export const useAdminServices = () => useQuery({ queryKey: ["admin", "services", "list"], queryFn: servicesApi.listAll, enabled: USE_BACKEND_SERVICES });
export const useAdminService = (id: string) => useQuery({ queryKey: ["admin", "services", "detail", id], queryFn: () => servicesApi.get(id), enabled: USE_BACKEND_SERVICES });
export const useModerationQueue = (tab: ModerationTab, flagged: boolean) =>
  useQuery({ queryKey: ["admin", "moderation", tab, flagged], queryFn: () => servicesApi.queue(tab, flagged), enabled: USE_BACKEND_SERVICES });

const SUCCESS: Record<ServiceAction, string> = {
  approve: "Service approved and published", reject: "Service rejected", "request-changes": "Change request sent",
  suspend: "Service suspended", unpublish: "Service unpublished", reinstate: "Service reinstated",
};

export function useRefreshServices() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["admin", "services"] });
    qc.invalidateQueries({ queryKey: ["admin", "moderation"] });
    qc.invalidateQueries({ queryKey: ["admin", "audit"] });
  };
}

export function useServiceAction() {
  const refresh = useRefreshServices();
  return useMutation({
    mutationFn: (v: { id: string; action: ServiceAction; reason?: string }) => servicesApi.act(v.id, v.action, v.reason),
    onSuccess: (_r, v) => { refresh(); toast.success(SUCCESS[v.action]); },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useFeatureService() {
  const refresh = useRefreshServices();
  return useMutation({
    mutationFn: (v: { id: string; featured: boolean }) => servicesApi.feature(v.id, v.featured),
    onSuccess: (_r, v) => { refresh(); toast.success(v.featured ? "Service featured on the homepage" : "Removed from featured"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useAddServiceNote() {
  const refresh = useRefreshServices();
  return useMutation({
    mutationFn: (v: { id: string; note: string }) => servicesApi.addNote(v.id, v.note),
    onSuccess: () => { refresh(); toast.success("Note saved"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
}
