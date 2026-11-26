import { CUSTOMERS, ORDERS, PROVIDERS, daysAgo } from "./adminData";
import { ADMIN_AGENTS, makeRng } from "./a3Rng";

const R = makeRng(6013);
export type TicketStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export interface TicketMsg { id: string; from: "requester" | "agent"; author: string; text: string; time: string }
export interface Ticket {
  id: string; subject: string; requesterType: "Customer" | "Provider"; requesterId: string; requesterName: string; priority: TicketPriority;
  category: string; assignee: string | null; status: TicketStatus; createdAt: string; updatedAt: string; orderId?: string; notes: string;
  thread: TicketMsg[]; csat?: number; firstResponseMins: number;
}
const SUBJECTS: [string, string, "Customer" | "Provider"][] = [
  ["Charged twice for my booking", "Payment", "Customer"], ["Cannot reschedule my appointment", "Booking", "Customer"], ["Provider asked for extra cash", "Provider conduct", "Customer"],
  ["Payout has not arrived", "Payout", "Provider"], ["How do I upgrade to the Pro plan?", "Subscription", "Provider"], ["Account verification stuck", "Account", "Provider"],
  ["App shows wrong service area", "Technical", "Customer"], ["Refund still pending after 7 days", "Payment", "Customer"], ["Need invoice for tax purposes", "Billing", "Provider"],
  ["Review removed without notice", "Reviews", "Provider"], ["Unable to log in with phone number", "Account", "Customer"], ["Customer left an unfair review", "Reviews", "Provider"],
];
const ST: TicketStatus[] = ["OPEN", "IN_REVIEW", "OPEN", "IN_REVIEW", "RESOLVED", "OPEN", "CLOSED", "IN_REVIEW", "RESOLVED", "OPEN", "CLOSED", "OPEN"];
const PR: TicketPriority[] = ["HIGH", "MEDIUM", "URGENT", "HIGH", "LOW", "MEDIUM", "LOW", "HIGH", "LOW", "MEDIUM", "LOW", "MEDIUM"];

export const TICKETS: Ticket[] = SUBJECTS.map(([subject, category, type], i) => {
  const rq = type === "Customer" ? CUSTOMERS[(i * 3) % CUSTOMERS.length] : PROVIDERS[i % PROVIDERS.length];
  const created = R.between(0, 20);
  const status = ST[i];
  const assignee = status === "OPEN" && i % 2 === 0 ? null : ADMIN_AGENTS[i % ADMIN_AGENTS.length];
  const thread: TicketMsg[] = [{ id: `tm${i}a`, from: "requester", author: rq.name, text: `${subject}. Please help me resolve this as soon as possible.`, time: `${daysAgo(created)} 09:30` }];
  if (status !== "OPEN") thread.push({ id: `tm${i}b`, from: "agent", author: assignee ?? ADMIN_AGENTS[0], text: "Thanks for contacting ServiceHub. We are looking into this now and will update you shortly.", time: `${daysAgo(Math.max(0, created - 1))} 11:05` });
  return {
    id: `TCK-${4400 + i}`, subject, requesterType: type, requesterId: rq.id, requesterName: rq.name, priority: PR[i], category, assignee, status,
    createdAt: daysAgo(created), updatedAt: daysAgo(Math.max(0, created - (status === "OPEN" ? 0 : 1))), orderId: i % 3 === 0 ? ORDERS[i % ORDERS.length].id : undefined, notes: "",
    thread, csat: status === "CLOSED" ? R.between(3, 5) : undefined, firstResponseMins: R.between(8, 95),
  };
});
export const getTicket = (id: string) => TICKETS.find((t) => t.id === id);
export const CANNED_REPLIES = [
  { label: "Acknowledge & investigate", text: "Thanks for reaching out. We have started investigating and will get back to you within 24 hours." },
  { label: "Refund initiated", text: "We have initiated your refund. It should reach your original payment method within 3–5 business days." },
  { label: "Need more info", text: "Could you share your order number and a screenshot of the issue so we can look into this faster?" },
  { label: "Resolved – closing", text: "We believe this is now resolved. If you still face any problem, simply reply and we will reopen the ticket." },
];
