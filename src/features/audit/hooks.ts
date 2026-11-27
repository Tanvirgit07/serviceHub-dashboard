"use client";

import { useQuery } from "@tanstack/react-query";
import { USE_BACKEND_AUDIT } from "@/lib/backend";
import { auditApi } from "./api";

const KEY = ["admin", "audit"] as const;

export const useAuditLogs = () => useQuery({ queryKey: [...KEY, "all"], queryFn: auditApi.listAll, enabled: USE_BACKEND_AUDIT });
export const useAuditDetail = (id: string | null) =>
  useQuery({ queryKey: [...KEY, "detail", id], queryFn: () => auditApi.get(id as string), enabled: USE_BACKEND_AUDIT && !!id });
