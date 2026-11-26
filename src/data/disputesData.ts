import { ORDERS, daysAgo } from "./adminData";
import { makeRng } from "./a3Rng";

const R = makeRng(9917);
export type DisputeType = "Late arrival" | "Poor quality" | "No-show" | "Overcharge" | "Damage";
export type DisputeStatus = "OPEN" | "UNDER_REVIEW" | "ESCALATED" | "RESOLVED" | "CLOSED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export interface ThreadMsg { id: string; from: "customer" | "provider" | "admin"; to?: "customer" | "provider"; text: string; time: string }
export interface TimelineEvent { id: string; label: string; time: string }
export interface Dispute {
  id: string; orderId: string; type: DisputeType; priority: Priority; status: DisputeStatus; amount: number; openedAt: string; slaHours: number;
  description: string; evidence: string[]; thread: ThreadMsg[]; timeline: TimelineEvent[]; notes: string; resolution?: string;
}
const TYPES: DisputeType[] = ["Late arrival", "Poor quality", "No-show", "Overcharge", "Damage"];
const DESC: Record<DisputeType, string> = {
  "Late arrival": "The technician arrived over two hours after the scheduled slot without any notice.",
  "Poor quality": "The work was incomplete and the issue came back the same day.",
  "No-show": "Nobody turned up at the agreed time and the provider stopped answering calls.",
  Overcharge: "The provider asked for extra cash on site beyond the price shown in the booking.",
  Damage: "The provider damaged a wall tile during the job and refuses to cover it.",
};
const STATUS: DisputeStatus[] = ["OPEN", "UNDER_REVIEW", "OPEN", "ESCALATED", "RESOLVED", "UNDER_REVIEW", "CLOSED", "OPEN", "RESOLVED", "UNDER_REVIEW", "OPEN", "CLOSED", "ESCALATED", "OPEN"];
const PRIORITY: Priority[] = ["HIGH", "MEDIUM", "URGENT", "HIGH", "LOW", "MEDIUM", "LOW", "HIGH", "MEDIUM", "MEDIUM", "LOW", "LOW", "URGENT", "MEDIUM"];

export const DISPUTES: Dispute[] = ORDERS.filter((o) => o.status !== "PENDING").slice(0, 14).map((o, i) => {
  const type = TYPES[i % TYPES.length];
  const opened = R.between(0, 25);
  const status = STATUS[i];
  return {
    id: `DSP-${2200 + i}`, orderId: o.id, type, priority: PRIORITY[i], status, amount: o.amount, openedAt: daysAgo(opened), slaHours: [24, 48, 72][i % 3],
    description: DESC[type], evidence: i % 2 ? ["photo-1.jpg", "chat-screenshot.png"] : ["photo-1.jpg", "photo-2.jpg", "invoice.pdf"],
    thread: [
      { id: `m${i}a`, from: "customer", text: DESC[type], time: `${daysAgo(opened)} 10:12` },
      { id: `m${i}b`, from: "provider", text: "We followed the agreed schedule and the customer did not respond on arrival.", time: `${daysAgo(Math.max(0, opened - 1))} 13:40` },
    ],
    timeline: [
      { id: `t${i}a`, label: "Dispute opened by customer", time: daysAgo(opened) },
      { id: `t${i}b`, label: "Provider responded", time: daysAgo(Math.max(0, opened - 1)) },
      ...(status !== "OPEN" ? [{ id: `t${i}c`, label: "Assigned to admin for review", time: daysAgo(Math.max(0, opened - 2)) }] : []),
      ...(status === "RESOLVED" || status === "CLOSED" ? [{ id: `t${i}d`, label: "Resolved", time: daysAgo(Math.max(0, opened - 4)) }] : []),
    ],
    notes: "", resolution: status === "RESOLVED" ? "Partial refund issued to customer." : undefined,
  };
});
export const getDispute = (id: string) => DISPUTES.find((d) => d.id === id);
