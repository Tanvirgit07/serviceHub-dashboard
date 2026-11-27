import type { ApiBusinessStatus, ApiTone } from "./api";

/** The API says VERIFIED where the verification UI says APPROVED. */
export type UiVerificationStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

export const toUiStatus = (s: ApiBusinessStatus): UiVerificationStatus => (s === "VERIFIED" ? "APPROVED" : s);
export const toApiStatus = (s: UiVerificationStatus): ApiBusinessStatus => (s === "APPROVED" ? "VERIFIED" : s);

export const DOC_LABEL: Record<string, string> = { TRADE_LICENSE: "Trade licence", NID: "National ID", TIN: "TIN certificate", OTHER: "Other document" };

export const formatBytes = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`);

export const TONE_CLASS: Record<ApiTone, string> = { INFO: "bg-primary", SUCCESS: "bg-emerald-500", WARNING: "bg-amber-500", DANGER: "bg-rose-500" };

export const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
