import { BUSINESSES, TODAY, daysAgo, type Business } from "./adminData";

export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface VerificationDoc { name: string; type: string; size: string; valid: boolean | null }
export interface VerificationRequest {
  id: string;
  businessId: string;
  submittedAt: string;
  status: VerificationStatus;
  /** 1 = first submission, 2+ = resubmission after rejection / change request */
  attempt: number;
  note?: string;
  reviewedAt?: string;
  reviewer?: string;
  docs: VerificationDoc[];
}
export type VerificationRow = VerificationRequest & { business: Business };

export function daysBetween(fromIso: string, toIso: string = TODAY): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((b - a) / 86400000));
}

const docsOf = (b: Business, valid: boolean | null): VerificationDoc[] =>
  b.documents.map((d) => ({ name: d.name, type: d.type, size: d.size, valid }));

/** Requests derived from businesses + a couple of seeded resubmissions. */
export const VERIFICATION_REQUESTS: VerificationRequest[] = [
  ...BUSINESSES.map((b, i): VerificationRequest => {
    const base = { id: `vr-${String(i + 1).padStart(3, "0")}`, businessId: b.id, attempt: 1 };
    if (b.status === "PENDING")
      return { ...base, submittedAt: daysAgo(i % 2 === 0 ? 4 : 1), status: "PENDING", docs: docsOf(b, null) };
    if (b.status === "REJECTED")
      return { ...base, submittedAt: daysAgo(20), status: "REJECTED", reviewedAt: daysAgo(18), reviewer: "Tanvir Ahmed", note: "Trade licence expired. Please upload a valid licence.", docs: docsOf(b, false) };
    return { ...base, submittedAt: b.verifiedAt ? daysAgo(Math.min(400, 4 + i * 7)) : daysAgo(30), status: "APPROVED", reviewedAt: b.verifiedAt ?? daysAgo(25), reviewer: i % 2 ? "Nusrat Jahan" : "Tanvir Ahmed", note: "All documents verified.", docs: docsOf(b, true) };
  }),
  // resubmission of the rejected business
  { id: "vr-101", businessId: "biz-009", submittedAt: daysAgo(2), status: "PENDING", attempt: 2, note: "Resubmitted with renewed trade licence.", docs: docsOf(BUSINESSES[8], null) },
  // resubmission after "changes requested" on a pending business
  { id: "vr-102", businessId: "biz-007", submittedAt: daysAgo(5), status: "PENDING", attempt: 2, note: "Updated NID scan as requested.", docs: docsOf(BUSINESSES[6], null) },
];

export interface HistoryEvent { id: string; title: string; date: string; by: string; note?: string; tone: "blue" | "emerald" | "rose" | "amber" }

/** Verification history timeline for a business detail page. */
export function historyForBusiness(b: Business): HistoryEvent[] {
  const ev: HistoryEvent[] = [{ id: `${b.id}-h1`, title: "Business registered", date: b.createdAt, by: "System", tone: "blue" }];
  const reqs = VERIFICATION_REQUESTS.filter((r) => r.businessId === b.id).sort((x, y) => x.submittedAt.localeCompare(y.submittedAt));
  for (const r of reqs) {
    ev.push({ id: `${r.id}-s`, title: r.attempt > 1 ? `Documents resubmitted (attempt ${r.attempt})` : "Verification documents submitted", date: r.submittedAt, by: b.name, tone: "amber" });
    if (r.status === "APPROVED") ev.push({ id: `${r.id}-a`, title: "Business verified", date: r.reviewedAt ?? r.submittedAt, by: r.reviewer ?? "Admin", note: r.note, tone: "emerald" });
    if (r.status === "REJECTED") ev.push({ id: `${r.id}-r`, title: "Verification rejected", date: r.reviewedAt ?? r.submittedAt, by: r.reviewer ?? "Admin", note: r.note, tone: "rose" });
  }
  if (b.status === "SUSPENDED") ev.push({ id: `${b.id}-sus`, title: "Business suspended", date: daysAgo(6), by: "Tanvir Ahmed", note: "Multiple customer complaints under review.", tone: "rose" });
  return ev.sort((x, y) => x.date.localeCompare(y.date));
}
