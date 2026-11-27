import type { ApiServiceCheck } from "./api";

export const CHECK_OK: Record<ApiServiceCheck["key"], string> = {
  price: "Price is within the normal range for this category", duplicate: "No duplicate listing found",
  images: "Multiple photos uploaded", description: "Description is detailed enough",
};
export const FLAG_LABEL: Record<string, string> = { REJECTED: "Rejected", CHANGES_REQUESTED: "Changes requested", SUSPENDED: "Suspended", UNPUBLISHED: "Unpublished" };
export const durationLabel = (m: number | null) => (m == null ? "—" : m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`);
export const noteTone = (action: string) => (/reject|suspend|unpublish/i.test(action) ? "bg-rose-500" : /approve|reinstate|publish/i.test(action) ? "bg-emerald-500" : /change|feature/i.test(action) ? "bg-amber-500" : "bg-primary");
export const actionLabel = (a: string) => a.replace(/[_-]+/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
