"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_SUBSCRIPTIONS } from "@/lib/backend";
import { ApiError } from "@/lib/apiClient";
import { subscriptionsAdminApi, type Interval, type PageQuery, type PlanInput, type SubsFilter } from "./api";

const on = USE_BACKEND_SUBSCRIPTIONS;
const root = ["admin", "subscriptions"] as const;
const message = (e: unknown) => (e instanceof ApiError && e.status === 403 ? "No access — your role does not allow this action." : e instanceof Error ? e.message : "Something went wrong");

export const useAdminPlans = () => useQuery({ queryKey: [...root, "plans"], queryFn: subscriptionsAdminApi.plans, enabled: on });
export const useAdminSubscriptions = (q: SubsFilter & PageQuery) => useQuery({ queryKey: [...root, "list", q], queryFn: () => subscriptionsAdminApi.list(q), enabled: on, placeholderData: keepPreviousData });
export const useAdminInvoices = (q: { status?: string; page: number; limit: number }) => useQuery({ queryKey: [...root, "invoices", q], queryFn: () => subscriptionsAdminApi.invoices(q), enabled: on, placeholderData: keepPreviousData });

function useAct<V, R>(fn: (v: V) => Promise<R>, success: string) {
  const qc = useQueryClient();
  const refresh = () => { qc.invalidateQueries({ queryKey: root }); qc.invalidateQueries({ queryKey: ["admin", "audit"] }); };
  return useMutation({ mutationFn: fn, onSuccess: () => { refresh(); toast.success(success); }, onError: (e) => { refresh(); toast.error(message(e)); } });
}
export const useSubscriptionAdminActions = () => ({
  createPlan: useAct((d: PlanInput) => subscriptionsAdminApi.createPlan(d), "Plan created"),
  updatePlan: useAct((v: { id: string; data: Partial<PlanInput> }) => subscriptionsAdminApi.updatePlan(v.id, v.data), "Plan updated"),
  change: useAct((v: { ref: string; planId: string; interval?: Interval; reason: string }) => subscriptionsAdminApi.change(v.ref, { planId: v.planId, interval: v.interval, reason: v.reason }), "Plan changed"),
  cancel: useAct((v: { ref: string; reason: string; immediately?: boolean }) => subscriptionsAdminApi.cancel(v.ref, { reason: v.reason, immediately: v.immediately }), "Subscription cancelled"),
  reactivate: useAct((v: { ref: string; reason: string }) => subscriptionsAdminApi.reactivate(v.ref, { reason: v.reason }), "Subscription reactivated"),
  markPaid: useAct((v: { id: string; reference: string }) => subscriptionsAdminApi.markPaid(v.id, v.reference), "Payment confirmed — the plan is active"),
  voidInvoice: useAct((v: { id: string; reason: string }) => subscriptionsAdminApi.voidInvoice(v.id, v.reason), "Invoice voided"),
});
