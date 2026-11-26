import { ORDERS, PROVIDERS, daysAgo, getCustomer, getProvider } from "./adminData";
import { makeRng } from "./a3Rng";

const R = makeRng(7391);

/* -------------------------------- payments -------------------------------- */
export type PaymentStatus = "PAID" | "PENDING" | "FAILED" | "REFUNDED";
export interface Payment {
  id: string; orderId: string; orderNumber: string; customerId: string; providerId: string;
  method: string; amount: number; fee: number; status: PaymentStatus; createdAt: string; reference: string;
}
export const PAYMENTS: Payment[] = ORDERS.map((o, i) => ({
  id: `PAY-${70200 + i}`, orderId: o.id, orderNumber: o.number, customerId: o.customerId, providerId: o.providerId,
  method: o.method, amount: o.amount, fee: Math.round(o.amount * 0.025 * 100) / 100, status: o.paymentStatus as PaymentStatus,
  createdAt: o.createdAt, reference: `TXN${R.between(100000, 999999)}${R.between(10, 99)}`,
}));

/* --------------------------------- refunds -------------------------------- */
export type RefundStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "PROCESSED";
export interface Refund {
  id: string; orderId: string; orderNumber: string; customerId: string; providerId: string; amount: number; originalAmount: number;
  reason: string; status: RefundStatus; requestedAt: string; requestedBy: "Customer" | "Provider" | "Admin"; note?: string;
}
const REASONS = ["Order cancelled before service", "Provider did not show up", "Service quality not as described", "Duplicate payment", "Provider cancelled the booking", "Overcharged by provider"];
const REFUND_STATUS: RefundStatus[] = ["REQUESTED", "REQUESTED", "APPROVED", "PROCESSED", "PROCESSED", "REJECTED", "REQUESTED", "PROCESSED"];
const refundSources = ORDERS.filter((o) => o.status === "CANCELLED" || o.paymentStatus === "REFUNDED");
const extraSources = ORDERS.filter((o) => o.status === "COMPLETED").slice(0, 5);
export const REFUNDS: Refund[] = [...refundSources, ...extraSources].map((o, i) => ({
  id: `RF-${3100 + i}`, orderId: o.id, orderNumber: o.number, customerId: o.customerId, providerId: o.providerId,
  amount: i >= refundSources.length ? Math.round(o.amount * 0.5 * 100) / 100 : o.amount, originalAmount: o.amount,
  reason: i >= refundSources.length ? "Service quality not as described" : R.pick(REASONS), status: REFUND_STATUS[i % REFUND_STATUS.length],
  requestedAt: daysAgo(R.between(0, 20)), requestedBy: R.pick(["Customer", "Customer", "Customer", "Provider", "Admin"] as const),
}));

/* --------------------------------- payouts -------------------------------- */
export type PayoutStatus = "REQUESTED" | "SCHEDULED" | "PAID" | "FAILED";
export interface Payout { id: string; providerId: string; amount: number; method: "Bank transfer" | "bKash" | "Nagad"; requestedAt: string; status: PayoutStatus; reference: string; note?: string }
const PAYOUT_STATUS: PayoutStatus[] = ["REQUESTED", "REQUESTED", "SCHEDULED", "PAID", "PAID", "PAID", "FAILED", "REQUESTED", "SCHEDULED", "PAID"];
export const PAYOUTS: Payout[] = Array.from({ length: 24 }, (_, i) => ({
  id: `PO-${5100 + i}`, providerId: PROVIDERS[i % PROVIDERS.length].id, amount: R.between(120, 2400) + R.between(0, 99) / 100,
  method: R.pick(["Bank transfer", "bKash", "Nagad"] as const), requestedAt: daysAgo(R.between(0, 45)), status: PAYOUT_STATUS[i % PAYOUT_STATUS.length],
  reference: `REF-${R.between(100000, 999999)}`,
}));

/* ------------------------------- commissions ------------------------------- */
export interface ProviderOverride { providerId: string; rate: number; reason: string }
export const INITIAL_OVERRIDES: ProviderOverride[] = [
  { providerId: PROVIDERS[0].id, rate: 8, reason: "Top-rated partner" },
  { providerId: PROVIDERS[9].id, rate: 6, reason: "Enterprise contract" },
];
export interface Tier { id: string; minVolume: number; rate: number }
export const INITIAL_TIERS: Tier[] = [
  { id: "t1", minVolume: 0, rate: 12 }, { id: "t2", minVolume: 2000, rate: 10 }, { id: "t3", minVolume: 5000, rate: 8 },
];

export function providerName(id: string) { return getProvider(id)?.name ?? id; }
export function customerName(id: string) { return getCustomer(id)?.name ?? id; }
