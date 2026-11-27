"use client";

import { useQuery } from "@tanstack/react-query";
import { USE_BACKEND_SETTINGS } from "@/lib/backend";
import { settingsApi } from "./api";

export const SETTINGS_KEY = ["admin", "settings"] as const;
export const useSettings = () => useQuery({ queryKey: SETTINGS_KEY, queryFn: settingsApi.get, enabled: USE_BACKEND_SETTINGS });
