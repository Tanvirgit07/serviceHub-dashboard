"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/backend";
import { errorMessage } from "../customers/hooks";
import { notificationsApi } from "./api";

export const notifKeys = { all: ["admin", "notif"] as const, unread: ["admin", "notif", "unread"] as const, broadcasts: ["admin", "notif", "broadcasts"] as const };

export const useNotifications = (q: { page?: number; limit?: number; unread?: boolean }, enabled = true) =>
  useQuery({ queryKey: [...notifKeys.all, "list", q], queryFn: () => notificationsApi.list(q), enabled: USE_BACKEND_NOTIFICATIONS && enabled, placeholderData: keepPreviousData, staleTime: 10_000, retry: 1 });

export const useUnread = () =>
  useQuery({ queryKey: notifKeys.unread, queryFn: notificationsApi.unread, enabled: USE_BACKEND_NOTIFICATIONS, staleTime: 30_000, refetchInterval: 120_000, retry: 1 });

export function useNotificationMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: notifKeys.all });
  return {
    read: useMutation({ mutationFn: (id: string) => notificationsApi.read(id), onSettled: refresh }),
    readAll: useMutation({ mutationFn: notificationsApi.readAll, onSuccess: () => toast.success("All caught up"), onError: (e) => toast.error(errorMessage(e)), onSettled: refresh }),
    remove: useMutation({ mutationFn: (id: string) => notificationsApi.remove(id), onError: (e) => toast.error(errorMessage(e)), onSettled: refresh }),
  };
}

export const useBroadcasts = (page: number) =>
  useQuery({ queryKey: [...notifKeys.broadcasts, page], queryFn: () => notificationsApi.broadcasts(page), enabled: USE_BACKEND_NOTIFICATIONS, placeholderData: keepPreviousData, retry: false });

export function useSendBroadcast() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.broadcast,
    onSuccess: (r) => toast.success(`Sent to ${r.recipients} account${r.recipients === 1 ? "" : "s"}`),
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => { qc.invalidateQueries({ queryKey: notifKeys.broadcasts }); qc.invalidateQueries({ queryKey: ["admin", "audit"] }); },
  });
}
