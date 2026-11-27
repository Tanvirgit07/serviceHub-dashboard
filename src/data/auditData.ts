/** ~60 deterministic audit log entries (local LCG so it never disturbs adminData's seed). */
import { ADMIN_USERS } from "./adminUsersData";
import { BUSINESSES, CUSTOMERS, ORDERS, PROVIDERS, SERVICES } from "./adminData";

let s = 987654321;
const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];

export type AuditCategory = "User" | "Business" | "Service" | "Order" | "Finance" | "Settings" | "Auth" | "Other";
export interface AuditLog {
  id: string; actorId: string; actor: string; action: string; category: AuditCategory; entityType: string; entityId: string; entityLabel: string;
  entityHref?: string; ip: string; device: string; timestamp: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null;
}

const DEVICES = ["Chrome · macOS", "Chrome · Windows", "Safari · iOS", "Firefox · Linux", "Edge · Windows"];
const staff = ADMIN_USERS.filter((u) => u.status === "ACTIVE");

type Gen = () => Omit<AuditLog, "id" | "actorId" | "actor" | "ip" | "device" | "timestamp">;
const GENS: Gen[] = [
  () => { const c = pick(CUSTOMERS); return { action: "Suspended customer", category: "User", entityType: "Customer", entityId: c.id, entityLabel: c.name, entityHref: `/customers/${c.id}`, before: { status: "ACTIVE" }, after: { status: "SUSPENDED", reason: "Multiple payment chargebacks" } }; },
  () => { const c = pick(CUSTOMERS); return { action: "Reactivated customer", category: "User", entityType: "Customer", entityId: c.id, entityLabel: c.name, entityHref: `/customers/${c.id}`, before: { status: "SUSPENDED" }, after: { status: "ACTIVE" } }; },
  () => { const p = pick(PROVIDERS); return { action: "Verified provider", category: "User", entityType: "Provider", entityId: p.id, entityLabel: p.name, entityHref: `/providers/${p.id}`, before: { verified: false }, after: { verified: true } }; },
  () => { const p = pick(PROVIDERS); return { action: "Changed provider plan", category: "User", entityType: "Provider", entityId: p.id, entityLabel: p.name, entityHref: `/providers/${p.id}`, before: { plan: "FREE" }, after: { plan: "PRO" } }; },
  () => { const b = pick(BUSINESSES); return { action: "Approved business verification", category: "Business", entityType: "Business", entityId: b.id, entityLabel: b.name, entityHref: `/businesses/${b.id}`, before: { status: "PENDING" }, after: { status: "VERIFIED" } }; },
  () => { const b = pick(BUSINESSES); return { action: "Rejected business verification", category: "Business", entityType: "Business", entityId: b.id, entityLabel: b.name, entityHref: `/businesses/${b.id}`, before: { status: "PENDING" }, after: { status: "REJECTED", reason: "Trade licence expired" } }; },
  () => { const v = pick(SERVICES); return { action: "Approved service", category: "Service", entityType: "Service", entityId: v.id, entityLabel: v.title, entityHref: `/services/${v.id}`, before: { status: "PENDING_APPROVAL" }, after: { status: "PUBLISHED" } }; },
  () => { const v = pick(SERVICES); return { action: "Suspended service", category: "Service", entityType: "Service", entityId: v.id, entityLabel: v.title, entityHref: `/services/${v.id}`, before: { status: "PUBLISHED" }, after: { status: "SUSPENDED", reason: "Misleading pricing" } }; },
  () => { const o = pick(ORDERS); return { action: "Cancelled order", category: "Order", entityType: "Order", entityId: o.id, entityLabel: o.number, entityHref: `/orders/${o.id}`, before: { status: "CONFIRMED" }, after: { status: "CANCELLED", refund: true } }; },
  () => { const o = pick(ORDERS); return { action: "Issued refund", category: "Finance", entityType: "Order", entityId: o.id, entityLabel: o.number, entityHref: `/orders/${o.id}`, before: { paymentStatus: "PAID" }, after: { paymentStatus: "REFUNDED", amount: o.amount } }; },
  () => { const p = pick(PROVIDERS); return { action: "Approved payout", category: "Finance", entityType: "Payout", entityId: `po-${Math.floor(r() * 900 + 100)}`, entityLabel: `Payout to ${p.name}`, entityHref: "/payouts", before: { status: "PENDING" }, after: { status: "PROCESSED", amount: Math.floor(r() * 900 + 200) } }; },
  () => ({ action: "Updated commission rate", category: "Settings", entityType: "Settings", entityId: "commission", entityLabel: "Default commission", entityHref: "/settings", before: { commission: 10 }, after: { commission: 12 } }),
  () => ({ action: "Updated cancellation window", category: "Settings", entityType: "Settings", entityId: "booking", entityLabel: "Booking rules", entityHref: "/settings", before: { cancellationHours: 12 }, after: { cancellationHours: 24 } }),
  () => ({ action: "Signed in", category: "Auth", entityType: "Session", entityId: "session", entityLabel: "Admin sign in", before: null, after: { method: "password", twoFA: true } }),
  () => ({ action: "Failed sign in attempt", category: "Auth", entityType: "Session", entityId: "session", entityLabel: "Admin sign in", before: null, after: { reason: "Invalid password", attempts: 2 } }),
];

export const AUDIT_LOGS: AuditLog[] = Array.from({ length: 60 }, (_, i) => {
  const g = pick(GENS)();
  const actor = pick(staff);
  const d = new Date("2026-11-26T10:00:00Z");
  d.setUTCMinutes(d.getUTCMinutes() - i * 190 - Math.floor(r() * 90));
  return {
    id: `log-${String(i + 1).padStart(3, "0")}`, actorId: actor.id, actor: actor.name, ...g,
    ip: `103.${Math.floor(r() * 200 + 20)}.${Math.floor(r() * 250)}.${Math.floor(r() * 250)}`, device: pick(DEVICES), timestamp: d.toISOString(),
  };
});
