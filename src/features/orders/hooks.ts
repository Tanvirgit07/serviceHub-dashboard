"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_ORDERS } from "@/lib/backend";
import { errorMessage } from "../customers/hooks";
import { ordersApi, type OrdersQuery } from "./api";

export const useAdminOrders = (q: OrdersQuery) =>
  useQuery({ queryKey: ["admin", "orders", "list", q], queryFn: () => ordersApi.list(q), enabled: USE_BACKEND_ORDERS, placeholderData: keepPreviousData });
export const useAdminOrder = (id: string) => useQuery({ queryKey: ["admin", "orders", "detail", id], queryFn: () => ordersApi.get(id), enabled: USE_BACKEND_ORDERS });
export const useBookingsCalendar = (q: { from: string; to: string; providerId?: string; status?: string }) =>
  useQuery({ queryKey: ["admin", "orders", "calendar", q], queryFn: () => ordersApi.calendar(q), enabled: USE_BACKEND_ORDERS, placeholderData: keepPreviousData });
export const useProviderOptions = (search: string) =>
  useQuery({ queryKey: ["admin", "providers", "options", search], queryFn: () => ordersApi.providers(search), enabled: USE_BACKEND_ORDERS, staleTime: 30_000 });

export function useRefreshOrders() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    qc.invalidateQueries({ queryKey: ["admin", "audit"] });
  };
}

export function useCancelOrder() {
  const refresh = useRefreshOrders();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) => ordersApi.cancel(v.id, v.reason),
    onSuccess: () => { refresh(); toast.success("Order cancelled"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useAddOrderNote() {
  const refresh = useRefreshOrders();
  return useMutation({
    mutationFn: (v: { id: string; note: string }) => ordersApi.addNote(v.id, v.note),
    onSuccess: () => { refresh(); toast.success("Note saved"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
}
