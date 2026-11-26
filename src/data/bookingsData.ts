import { ORDERS, TODAY, daysAhead, type OrderStatus } from "./adminData";

export interface Booking {
  id: string;
  orderId: string;
  number: string;
  date: string;
  slot: string;
  status: OrderStatus;
  customerId: string;
  providerId: string;
  serviceId: string;
  rescheduled: number;
  noShowFlag: boolean;
  /** hours until the slot starts (approx, for upcoming bookings) */
  hoursUntil: number;
  risks: string[];
}

/** Bookings = schedule view of ORDERS, with deterministic risk flags. */
export const BOOKINGS: Booking[] = ORDERS.map((o, i) => {
  const active = o.status === "PENDING" || o.status === "CONFIRMED" || o.status === "IN_PROGRESS";
  let date = o.scheduledAt;
  // pin a few active bookings to today / tomorrow so the monitor has live data
  if (active && i % 6 === 0) date = TODAY;
  else if (active && i % 6 === 1) date = daysAhead(1);
  const rescheduled = i % 9 === 0 ? 2 : i % 5 === 0 ? 1 : 0;
  const noShowFlag = o.status === "CONFIRMED" && i % 11 === 0;
  const hoursUntil = active ? Math.max(0, Math.round((new Date(`${date}T12:00:00Z`).getTime() - new Date(`${TODAY}T08:00:00Z`).getTime()) / 3600000)) : 9999;
  const risks: string[] = [];
  if (o.status === "PENDING" && hoursUntil < 24) risks.push("Unconfirmed < 24h");
  if (noShowFlag) risks.push("Provider no-show flagged");
  if (rescheduled >= 2 && active) risks.push("Rescheduled twice");
  return { id: o.id, orderId: o.id, number: o.number, date, slot: o.slot, status: o.status, customerId: o.customerId, providerId: o.providerId, serviceId: o.serviceId, rescheduled, noShowFlag, hoursUntil, risks };
});
