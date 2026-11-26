"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { errorMessage } from "../customers/hooks";
import type { ApiUserStatus } from "../customers/api";
import { providersApi } from "./api";

const KEY = ["admin", "providers"] as const;

export const useAllProviders = () =>
  useQuery({ queryKey: [...KEY, "all"], queryFn: providersApi.listAll, enabled: USE_BACKEND_USERS });

export const useProviderDetail = (id: string) =>
  useQuery({ queryKey: [...KEY, "detail", id], queryFn: () => providersApi.get(id), enabled: USE_BACKEND_USERS && !!id });

export const useSetProviderStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: ApiUserStatus; reason?: string }) => providersApi.setStatus(v.id, v.status, v.reason),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success(v.status === "ACTIVE" ? "Provider activated" : v.status === "SUSPENDED" ? "Provider suspended" : "Provider deactivated");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
};
