"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { USE_BACKEND_ANALYTICS } from "@/lib/backend";
import { analyticsApi, type Range, type ReportType } from "./api";

export const useOverview = (range: Range) => useQuery({ queryKey: ["admin", "overview", range], queryFn: () => analyticsApi.overview(range), enabled: USE_BACKEND_ANALYTICS, placeholderData: keepPreviousData, staleTime: 60_000, refetchInterval: 120_000 });
export const useReport = (type: ReportType, range: Range) => useQuery({ queryKey: ["admin", "report", type, range], queryFn: () => analyticsApi.report(type, range), enabled: USE_BACKEND_ANALYTICS, placeholderData: keepPreviousData, staleTime: 120_000, retry: false });
