import { CUSTOMERS, SERVICES, daysAgo } from "./adminData";
import { makeRng } from "./a3Rng";

const R = makeRng(3301);
export type ReviewStatus = "PUBLISHED" | "FLAGGED" | "HIDDEN";
export interface ReviewItem { id: string; rating: number; text: string; customerId: string; serviceId: string; providerId: string; date: string; status: ReviewStatus; reportCount: number; flagReason?: string }
export const FLAG_WORDS = ["scam", "fraud", "stupid", "idiot", "worst", "cheat", "refund now", "call me", "whatsapp", "http"];
const GOOD = ["Excellent service, arrived on time and very professional.", "Great value for money. Would book again.", "Quick, tidy and friendly team.", "Fixed the problem in one visit. Highly recommended.", "Very polite technician and clear pricing."];
const MID = ["Decent work but slightly late.", "Good result, though communication could be better.", "Okay service, price was a bit high."];
const BAD = ["Worst experience ever, total scam. Do not book!", "The technician was stupid and left the job half done.", "They tried to cheat me with extra charges. Call me on whatsapp 01711000000.", "Poor work, I want a refund now."];
export const REVIEWS: ReviewItem[] = Array.from({ length: 34 }, (_, i) => {
  const svc = SERVICES[i % SERVICES.length];
  const bad = i % 6 === 2;
  const mid = i % 5 === 1;
  const rating = bad ? R.between(1, 2) : mid ? 3 : R.between(4, 5);
  const text = bad ? R.pick(BAD) : mid ? R.pick(MID) : R.pick(GOOD);
  const hasWord = FLAG_WORDS.some((w) => text.toLowerCase().includes(w));
  const status: ReviewStatus = hasWord ? (i % 4 === 0 ? "HIDDEN" : "FLAGGED") : "PUBLISHED";
  return {
    id: `rev-${600 + i}`, rating, text, customerId: CUSTOMERS[(i * 5) % CUSTOMERS.length].id, serviceId: svc.id, providerId: svc.providerId, date: daysAgo(R.between(0, 60)), status,
    reportCount: status === "PUBLISHED" ? 0 : R.between(1, 6), flagReason: status === "PUBLISHED" ? undefined : R.pick(["Abusive language", "Contains contact details", "Reported by provider", "Suspected fake review"]),
  };
});
