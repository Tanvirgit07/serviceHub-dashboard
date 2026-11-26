import { PROVIDERS, daysAgo, daysAhead } from "./adminData";
import { makeRng } from "./a3Rng";

const R = makeRng(4421);
export interface Plan { id: string; name: string; monthly: number; yearly: number; commissionDiscount: number; maxServices: number; maxStaff: number; features: string[]; active: boolean; popular?: boolean }
export const INITIAL_PLANS: Plan[] = [
  { id: "plan-free", name: "Free", monthly: 0, yearly: 0, commissionDiscount: 0, maxServices: 3, maxStaff: 1, features: ["Basic business profile", "Up to 3 services", "Order management", "Email support"], active: true },
  { id: "plan-pro", name: "Pro", monthly: 19, yearly: 190, commissionDiscount: 2, maxServices: 15, maxStaff: 5, features: ["Everything in Free", "Up to 15 services", "Booking calendar", "Analytics dashboard", "Priority listing"], active: true, popular: true },
  { id: "plan-business", name: "Business", monthly: 49, yearly: 490, commissionDiscount: 4, maxServices: 100, maxStaff: 25, features: ["Everything in Pro", "Unlimited-style limits", "CRM & customer notes", "Staff management", "Dedicated account manager"], active: true },
];
export type SubStatus = "ACTIVE" | "TRIALING" | "EXPIRED" | "CANCELLED";
export interface Subscription { id: string; providerId: string; planId: string; status: SubStatus; cycle: "Monthly" | "Yearly"; startedAt: string; renewsAt: string }
const planFor = (p: string) => (p === "BUSINESS" ? "plan-business" : p === "PRO" ? "plan-pro" : "plan-free");
const SUB_STATUS: SubStatus[] = ["ACTIVE", "ACTIVE", "ACTIVE", "TRIALING", "ACTIVE", "EXPIRED", "ACTIVE", "CANCELLED", "ACTIVE", "ACTIVE"];
export const SUBSCRIPTIONS: Subscription[] = PROVIDERS.map((p, i) => ({
  id: `SUB-${900 + i}`, providerId: p.id, planId: planFor(p.plan), status: SUB_STATUS[i], cycle: i % 3 === 0 ? "Yearly" : "Monthly",
  startedAt: daysAgo(R.between(20, 380)), renewsAt: daysAhead(R.between(3, 300)),
}));
export const MRR_TREND = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"].map((label, i) => ({ label, mrr: 420 + i * 85 + R.between(0, 40), churn: R.between(1, 4) }));
