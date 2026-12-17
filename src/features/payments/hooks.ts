"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_PAYMENTS } from "@/lib/backend";
import { ApiError } from "@/lib/apiClient";
import { errorMessage } from "../customers/hooks";
import { categoriesApi } from "../categories/api";
import { saveBlob } from "./adapter";
import {
  commissionsApi, ledgerApi, optionsApi, paymentsApi, payoutsApi, refundsApi,
  type CommissionsFilter, type LedgerFilter, type PageQuery, type PaymentsFilter, type PayoutsFilter, type RefundsFilter, type RuleInput,
} from "./api";

const on = USE_BACKEND_PAYMENTS;
const keep = { placeholderData: keepPreviousData, enabled: on } as const;

export const useAdminPayments = (q: PaymentsFilter & PageQuery) => useQuery({ queryKey: ["admin", "payments", "list", q], queryFn: () => paymentsApi.list(q), ...keep });
export const useAdminPayment = (id: string | null) => useQuery({ queryKey: ["admin", "payments", "detail", id], queryFn: () => paymentsApi.get(id!), enabled: on && !!id });
export const useAdminRefunds = (q: RefundsFilter & PageQuery) => useQuery({ queryKey: ["admin", "refunds", "list", q], queryFn: () => refundsApi.list(q), ...keep });
export const useAdminRefund = (id: string | null) => useQuery({ queryKey: ["admin", "refunds", "detail", id], queryFn: () => refundsApi.get(id!), enabled: on && !!id });
export const useAdminPayouts = (q: PayoutsFilter & PageQuery) => useQuery({ queryKey: ["admin", "payouts", "list", q], queryFn: () => payoutsApi.list(q), ...keep });
export const useAdminPayout = (id: string | null) => useQuery({ queryKey: ["admin", "payouts", "detail", id], queryFn: () => payoutsApi.get(id!), enabled: on && !!id });
export const useCommissionRules = (q: CommissionsFilter & PageQuery) => useQuery({ queryKey: ["admin", "commissions", "list", q], queryFn: () => commissionsApi.list(q), ...keep });
export const useCommissionReport = (q: { from?: string; to?: string }, enabled = true) => useQuery({ queryKey: ["admin", "commissions", "report", q], queryFn: () => commissionsApi.report(q), placeholderData: keepPreviousData, enabled: on && enabled });
export const useLedger = (q: LedgerFilter & PageQuery) => useQuery({ queryKey: ["admin", "ledger", "list", q], queryFn: () => ledgerApi.list(q), ...keep });
export const useLedgerIntegrity = () => useQuery({ queryKey: ["admin", "ledger", "integrity"], queryFn: ledgerApi.integrity, enabled: on });
export const useCommissionCategories = () => useQuery({ queryKey: ["admin", "commissions", "categories"], queryFn: categoriesApi.listAll, enabled: on, staleTime: 60_000 });
export const useFinanceProviderOptions = (search: string) => useQuery({ queryKey: ["admin", "providers", "options", "finance", search], queryFn: () => optionsApi.providers(search), enabled: on, staleTime: 30_000 });

/** Money moved, so every related list (and the audit trail) is refreshed after any mutation. */
export function useRefreshFinance() {
  const qc = useQueryClient();
  return () => { for (const k of ["payments", "refunds", "commissions", "payouts", "ledger", "orders", "audit"]) qc.invalidateQueries({ queryKey: ["admin", k] }); };
}

function useFinanceMutation<V, R>(fn: (v: V) => Promise<R>, success: string, failure?: (e: unknown) => string) {
  const refresh = useRefreshFinance();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => { refresh(); toast.success(success); },
    onError: (e) => { refresh(); toast.error(e instanceof ApiError && e.status === 403 ? "No access — your role does not allow this action." : failure ? failure(e) : errorMessage(e)); },
  });
}

export const useApproveRefund = () => useFinanceMutation(
  (v: { id: string; note?: string; amount?: number }) => refundsApi.approve(v.id, v.note, v.amount), "Refund approved and sent back through the gateway",
  (e) => (e instanceof ApiError && e.status === 502 ? `Gateway refused — the request stays open, try again. ${e.message}` : errorMessage(e)),
);
export const useRejectRefund = () => useFinanceMutation((v: { id: string; note: string }) => refundsApi.reject(v.id, v.note), "Refund rejected");
export const useApprovePayout = () => useFinanceMutation((v: { id: string; note?: string }) => payoutsApi.approve(v.id, v.note), "Payout approved");
export const useRejectPayout = () => useFinanceMutation((v: { id: string; note: string }) => payoutsApi.reject(v.id, v.note), "Payout rejected");
export const useMarkPayoutPaid = () => useFinanceMutation((v: { id: string; reference: string }) => payoutsApi.markPaid(v.id, v.reference), "Payout marked as paid and recorded in the ledger");
export const useAutoPayPayout = () => useFinanceMutation((id: string) => payoutsApi.autoPay(id), "Payout auto-paid via gateway and recorded in the ledger");
export const useAutoPayBatch = () => useFinanceMutation((_v?: void) => payoutsApi.autoPayBatch(), "Batch auto-payout completed");
export const useCreateRule = () => useFinanceMutation((d: RuleInput) => commissionsApi.create(d), "Commission rule created");
export const useUpdateRule = () => useFinanceMutation((v: { id: string; data: Parameters<typeof commissionsApi.update>[1] }) => commissionsApi.update(v.id, v.data), "Commission rule updated");
export const useDeleteRule = () => useFinanceMutation((id: string) => commissionsApi.remove(id), "Commission rule deleted");

export const useExportPayments = () =>
  useMutation({
    mutationFn: paymentsApi.exportCsv,
    onSuccess: (csv) => { saveBlob(csv, "payments.csv"); toast.success("Payments exported"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
