import type { ApiOrder, ApiOrderStatus, ApiPaymentStatus } from "./api";

export const STATUSES: ApiOrderStatus[] = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"];
export const PAYMENT_STATUSES: ApiPaymentStatus[] = ["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"];
export const CANCELLABLE: ApiOrderStatus[] = ["PENDING", "CONFIRMED", "IN_PROGRESS"];
export const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
export const METHOD_LABEL: Record<string, string> = { CARD: "Card", BKASH: "bKash", NAGAD: "Nagad", CASH: "Cash" };
export const providerLabel = (o: ApiOrder) => o.provider.name;
export const addressLabel = (a: ApiOrder["address"]) => (a ? [a.label, a.line1, a.area, a.city].filter(Boolean).join(", ") || "—" : "—");
/** "YYYY-MM-DD" local calendar date (no timezone shifting). */
export const dayLabel = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "—");
export const dateTime = (iso: string) => new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
export const todayIso = () => new Date().toLocaleDateString("en-CA");
