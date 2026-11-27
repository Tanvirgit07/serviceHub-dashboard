import { ApiError } from "@/lib/apiClient";
import type { ReviewStatus } from "./api";

export const STATUS_LABEL: Record<ReviewStatus, string> = { VISIBLE: "Published", HIDDEN: "Hidden", FLAGGED: "Flagged" };
export const isForbidden = (e: unknown) => e instanceof ApiError && e.status === 403;
export const dateTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—");
export const excerpt = (t: string | null, n = 140) => { const s = (t ?? "").trim(); return s.length > n ? `${s.slice(0, n).trimEnd()}…` : s || "(no comment)"; };
