import { ApiError } from "@/lib/apiClient";
import type { LedgerAccount, LedgerKind, PaymentMethod } from "./api";

export const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
export const METHOD_LABEL: Record<PaymentMethod, string> = { CARD: "Card", BKASH: "bKash", NAGAD: "Nagad", CASH: "Cash" };
export const METHODS = Object.keys(METHOD_LABEL) as PaymentMethod[];
export const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "PARTIALLY_REFUNDED", "REFUNDED"] as const;
export const LEDGER_KINDS: LedgerKind[] = ["PAYMENT", "EARNING_RELEASE", "CASH_SETTLEMENT", "REFUND", "PAYOUT"];
export const LEDGER_ACCOUNTS: LedgerAccount[] = ["GATEWAY_CLEARING", "PLATFORM_REVENUE", "TAX_PAYABLE", "PROVIDER_PENDING", "PROVIDER_PAYABLE", "PAYOUTS"];
export const dateTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—");
export const dayOnly = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const isForbidden = (e: unknown) => e instanceof ApiError && e.status === 403;
export const loadMessage = (e: unknown) => (isForbidden(e) ? "You do not have access to this area (finance or super admin role required)." : e instanceof Error ? e.message : "Please try again.");
/** "2026-11" -> "Nov 26" */
export const monthLabel = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }); };
export const saveBlob = (content: string, name: string, type = "text/csv") => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};
