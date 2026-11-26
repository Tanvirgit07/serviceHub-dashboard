/**
 * Core dummy data for the ServiceHub admin dashboard. Deterministic (seeded) so
 * server and client renders match. Domain-specific data (payments, disputes,
 * tickets, logs …) lives in sibling files and is derived from these entities.
 */

/* ----------------------------- seeded random ------------------------------ */
let seed = 20261126;
export function rnd() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
export const between = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));

/** ISO date `daysAgo` days before the fixed "today" (2026-11-26). */
export const TODAY = "2026-11-26";
export function daysAgo(n: number): string {
  const d = new Date(`${TODAY}T10:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
export function daysAhead(n: number): string {
  return daysAgo(-n);
}

/* --------------------------------- types ---------------------------------- */
export type UserStatus = "ACTIVE" | "SUSPENDED" | "INACTIVE";
export type BusinessStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
export type ServiceStatus = "PUBLISHED" | "PENDING_APPROVAL" | "SUSPENDED" | "DRAFT";
export type OrderStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type PaymentStatus = "PAID" | "PENDING" | "REFUNDED" | "FAILED";

export interface Customer {
  id: string; name: string; email: string; phone: string; avatar: string; city: string;
  status: UserStatus; joinedAt: string; lastActive: string; orders: number; spent: number;
}
export interface Provider {
  id: string; businessId: string; name: string; email: string; phone: string; avatar: string; city: string;
  status: UserStatus; joinedAt: string; rating: number; jobs: number; earnings: number; plan: "FREE" | "PRO" | "BUSINESS"; verified: boolean;
}
export interface BusinessDoc { name: string; type: string; size: string; uploadedAt: string }
export interface Business {
  id: string; name: string; ownerId: string; category: string; city: string; address: string; phone: string; email: string;
  status: BusinessStatus; createdAt: string; verifiedAt?: string; services: number; rating: number; logo: string;
  employees: number; description: string; documents: BusinessDoc[];
}
export interface SubCategory { id: string; name: string }
export interface Category { id: string; name: string; slug: string; description: string; status: "ACTIVE" | "INACTIVE"; subcategories: SubCategory[]; commissionRate: number }
export interface Service {
  id: string; title: string; category: string; subcategory: string; price: number; providerId: string; businessId: string;
  status: ServiceStatus; rating: number; reviews: number; orders: number; createdAt: string; image: string; description: string; duration: string; flagReason?: string;
}
export interface Order {
  id: string; number: string; customerId: string; providerId: string; serviceId: string; status: OrderStatus; amount: number;
  commission: number; paymentStatus: PaymentStatus; method: "Card" | "bKash" | "Nagad" | "Cash"; createdAt: string; scheduledAt: string; slot: string; address: string; notes: string;
}

/* ------------------------------- customers -------------------------------- */
const CUSTOMER_NAMES = [
  "Tanvir Ahmed", "Sarah Khan", "Rafiq Hasan", "Nadia Islam", "Mahmud Alam", "Tania Rahman", "Imran Sheikh", "Farhana Begum",
  "Jamal Uddin", "Sumaiya Akter", "Arif Hossain", "Lamia Chowdhury", "Kamal Pasha", "Rima Sultana", "Shakib Anwar", "Mim Haque",
  "Rony Karim", "Nusrat Jahan", "Habib Rahman", "Sadia Noor", "Fahim Reza", "Anika Tabassum", "Zubayer Ali", "Maliha Khatun",
];
const CITIES = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Gazipur"];
const AREAS = ["Banani", "Gulshan", "Dhanmondi", "Uttara", "Mirpur", "Mohammadpur", "Bashundhara", "Badda"];
const USER_STATUS: UserStatus[] = ["ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE", "INACTIVE", "SUSPENDED"];

export const CUSTOMERS: Customer[] = CUSTOMER_NAMES.map((name, i) => {
  const slug = name.toLowerCase().replace(/\s+/g, ".");
  return {
    id: `cus-${String(i + 1).padStart(3, "0")}`, name, email: `${slug}@example.com`,
    phone: `+880 1${between(3, 9)}${between(10, 99)}-${between(100000, 999999)}`,
    avatar: `https://i.pravatar.cc/150?img=${(i * 3 + 5) % 70}`, city: i % 5 === 0 ? pick(CITIES) : "Dhaka",
    status: USER_STATUS[i % USER_STATUS.length], joinedAt: daysAgo(between(20, 420)), lastActive: daysAgo(between(0, 30)),
    orders: between(1, 18), spent: between(40, 1800),
  };
});

/* -------------------------------- providers ------------------------------- */
const BUSINESS_SEED: { name: string; owner: string; category: string; sub: string }[] = [
  { name: "Tanvir Cooling Solutions", owner: "Tanvir Hossain", category: "Appliances", sub: "AC Repair" },
  { name: "Sparkle Cleaners Ltd.", owner: "Shumi Akter", category: "Cleaning", sub: "Home Deep Clean" },
  { name: "Dhaka Plumbing Care", owner: "Abdul Karim", category: "Plumbing", sub: "Pipe Leak" },
  { name: "VoltMaster Electricians", owner: "Rubel Mia", category: "Electrical", sub: "Wiring" },
  { name: "ColorCraft Painters", owner: "Nasir Uddin", category: "Painting", sub: "Interior" },
  { name: "Glow Beauty Studio", owner: "Ayesha Siddika", category: "Beauty", sub: "Salon at Home" },
  { name: "SafeHome Pest Control", owner: "Monir Khan", category: "Pest Control", sub: "Termite" },
  { name: "FixIt Appliance Care", owner: "Sohel Rana", category: "Appliances", sub: "Refrigerator" },
  { name: "GreenLeaf Gardening", owner: "Mitu Das", category: "Gardening", sub: "Lawn Care" },
  { name: "QuickMove Packers", owner: "Hasan Mahmud", category: "Moving", sub: "Home Shifting" },
];
const BIZ_STATUS: BusinessStatus[] = ["VERIFIED", "VERIFIED", "VERIFIED", "VERIFIED", "VERIFIED", "PENDING", "PENDING", "VERIFIED", "REJECTED", "SUSPENDED"];
const PLANS: Provider["plan"][] = ["BUSINESS", "PRO", "PRO", "FREE", "FREE", "FREE", "FREE", "PRO", "FREE", "BUSINESS"];

export const PROVIDERS: Provider[] = BUSINESS_SEED.map((b, i) => ({
  id: `pro-${String(i + 1).padStart(3, "0")}`, businessId: `biz-${String(i + 1).padStart(3, "0")}`, name: b.owner,
  email: `${b.owner.toLowerCase().replace(/\s+/g, ".")}@${b.name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10)}.com`,
  phone: `+880 1${between(3, 9)}${between(10, 99)}-${between(100000, 999999)}`, avatar: `https://i.pravatar.cc/150?img=${(i * 7 + 11) % 70}`,
  city: "Dhaka", status: BIZ_STATUS[i] === "SUSPENDED" ? "SUSPENDED" : BIZ_STATUS[i] === "PENDING" ? "INACTIVE" : "ACTIVE",
  joinedAt: daysAgo(between(15, 600)), rating: Math.round((4 + rnd()) * 10) / 10, jobs: between(12, 1100), earnings: between(800, 52000),
  plan: PLANS[i], verified: BIZ_STATUS[i] === "VERIFIED",
}));

export const BUSINESSES: Business[] = BUSINESS_SEED.map((b, i) => ({
  id: `biz-${String(i + 1).padStart(3, "0")}`, name: b.name, ownerId: PROVIDERS[i].id, category: b.category, city: "Dhaka",
  address: `${between(10, 90)}, Road ${between(1, 20)}, ${pick(AREAS)}`, phone: PROVIDERS[i].phone, email: `contact@${b.name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12)}.com`,
  status: BIZ_STATUS[i], createdAt: PROVIDERS[i].joinedAt, verifiedAt: BIZ_STATUS[i] === "VERIFIED" ? daysAgo(between(2, 300)) : undefined,
  services: between(1, 6), rating: PROVIDERS[i].rating, logo: `https://i.pravatar.cc/150?img=${(i * 5 + 21) % 70}`, employees: between(1, 24),
  description: `${b.name} offers professional ${b.category.toLowerCase()} services across Dhaka with background-checked staff and transparent pricing.`,
  documents: [
    { name: "Trade licence.pdf", type: "Trade Licence", size: "1.2 MB", uploadedAt: daysAgo(between(1, 40)) },
    { name: "NID front & back.pdf", type: "Owner NID", size: "860 KB", uploadedAt: daysAgo(between(1, 40)) },
    { name: "TIN certificate.pdf", type: "TIN", size: "540 KB", uploadedAt: daysAgo(between(1, 40)) },
  ],
}));

/* ------------------------------- categories ------------------------------- */
const mk = (id: string, name: string, desc: string, subs: string[], rate: number): Category => ({
  id, name, slug: name.toLowerCase().replace(/\s+/g, "-"), description: desc, status: "ACTIVE", commissionRate: rate,
  subcategories: subs.map((s, i) => ({ id: `${id}-s${i + 1}`, name: s })),
});
export const CATEGORIES: Category[] = [
  mk("cat-1", "Appliances", "AC, refrigerator and home appliance servicing", ["AC Repair", "Refrigerator", "Washing Machine", "Water Heater"], 10),
  mk("cat-2", "Cleaning", "Deep cleaning, sofa and bathroom sanitization", ["Home Deep Clean", "Sofa & Carpet", "Bathroom", "Kitchen"], 12),
  mk("cat-3", "Plumbing", "Leaks, drains, faucets and fittings", ["Pipe Leak", "Drain Cleaning", "Faucet Repair", "Fittings"], 10),
  mk("cat-4", "Electrical", "Wiring, switchboards and lighting", ["Wiring", "Switchboard", "Lighting", "Fan Installation"], 10),
  mk("cat-5", "Painting", "Interior painting and touch-ups", ["Interior", "Touch-up", "Waterproofing"], 12),
  mk("cat-6", "Beauty", "Salon and spa services at home", ["Salon at Home", "Bridal", "Massage"], 15),
  mk("cat-7", "Pest Control", "Termite, cockroach and rodent control", ["Termite", "Cockroach", "Rodent"], 12),
  { ...mk("cat-8", "Gardening", "Lawn and garden care", ["Lawn Care", "Plant Care"], 10), status: "INACTIVE" },
  mk("cat-9", "Moving", "Home and office shifting", ["Home Shifting", "Office Shifting"], 8),
];

/* -------------------------------- services -------------------------------- */
const IMG = [
  "photo-1621905251189-08b45d6a269e", "photo-1581578731548-c64695cc6952", "photo-1585704032915-c3400ca199e7",
  "photo-1621905251189-08b45d6a269e", "photo-1562259949-e8e7689d7828",
];
const SERVICE_SEED: [string, number, number, string][] = [
  // title, provider index, price, subcategory
  ["AC Master Servicing & Gas Refill", 0, 45, "AC Repair"], ["Split AC Installation", 0, 60, "AC Repair"],
  ["Full Home Deep Cleaning", 1, 65, "Home Deep Clean"], ["Sofa & Carpet Steam Wash", 1, 38, "Sofa & Carpet"], ["Bathroom Deep Scrub", 1, 28, "Bathroom"],
  ["Emergency Pipe Leak Fix", 2, 35, "Pipe Leak"], ["Drain Unclogging", 2, 30, "Drain Cleaning"],
  ["Switchboard Repair", 3, 40, "Switchboard"], ["Home Wiring Inspection", 3, 55, "Wiring"], ["Ceiling Fan Installation", 3, 22, "Fan Installation"],
  ["Interior Wall Painting", 4, 120, "Interior"], ["Wall Touch-up Package", 4, 48, "Touch-up"],
  ["Bridal Makeup at Home", 5, 150, "Bridal"], ["Salon at Home - Basic", 5, 35, "Salon at Home"],
  ["Termite Treatment", 6, 90, "Termite"], ["Cockroach Control", 6, 40, "Cockroach"],
  ["Refrigerator Cooling Repair", 7, 42, "Refrigerator"], ["Washing Machine Service", 7, 36, "Washing Machine"],
  ["Lawn Mowing & Care", 8, 32, "Lawn Care"], ["Home Shifting (2 rooms)", 9, 220, "Home Shifting"],
  ["Office Deep Cleaning", 1, 180, "Home Deep Clean"], ["Instant Water Heater Fix", 7, 30, "Water Heater"],
];
const SVC_STATUS: ServiceStatus[] = ["PUBLISHED", "PUBLISHED", "PUBLISHED", "PUBLISHED", "PUBLISHED", "PUBLISHED", "PUBLISHED", "PUBLISHED", "PENDING_APPROVAL", "PUBLISHED", "PUBLISHED", "PENDING_APPROVAL", "PUBLISHED", "PUBLISHED", "SUSPENDED", "PUBLISHED", "PUBLISHED", "PUBLISHED", "DRAFT", "PENDING_APPROVAL", "PENDING_APPROVAL", "SUSPENDED"];

export const SERVICES: Service[] = SERVICE_SEED.map(([title, pi, price, sub], i) => {
  const biz = BUSINESSES[pi];
  const status = SVC_STATUS[i];
  return {
    id: `svc-${String(i + 1).padStart(3, "0")}`, title, category: biz.category, subcategory: sub, price, providerId: PROVIDERS[pi].id, businessId: biz.id,
    status, rating: Math.round((4 + rnd()) * 10) / 10, reviews: between(3, 320), orders: between(2, 420), createdAt: daysAgo(between(3, 400)),
    image: `https://images.unsplash.com/${IMG[pi % IMG.length]}?q=80&w=400&auto=format&fit=crop`, duration: pick(["30-45 mins", "1-2 hours", "2-3 hours", "Half day"]),
    description: `${title} by ${biz.name}. Includes inspection, on-site work and a post-service check with a satisfaction guarantee.`,
    flagReason: status === "SUSPENDED" ? pick(["Misleading pricing reported by customers", "Repeated no-show complaints", "Prohibited content in description"]) : undefined,
  };
});

/* --------------------------------- orders --------------------------------- */
const ORDER_STATUS: OrderStatus[] = ["COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED", "CONFIRMED", "IN_PROGRESS", "PENDING", "CANCELLED"];
const SLOTS = ["08:00 AM - 10:00 AM", "10:00 AM - 12:00 PM", "12:00 PM - 02:00 PM", "02:00 PM - 04:00 PM", "04:00 PM - 06:00 PM"];
const PUBLISHED = SERVICES.filter((s) => s.status === "PUBLISHED");

export const ORDERS: Order[] = Array.from({ length: 44 }, (_, i) => {
  const svc = pick(PUBLISHED);
  const cus = CUSTOMERS[i % CUSTOMERS.length];
  const status = ORDER_STATUS[(i * 5) % ORDER_STATUS.length];
  const created = i * 2 + between(0, 2);
  const rate = (CATEGORIES.find((c) => c.name === svc.category)?.commissionRate ?? 10) / 100;
  const amount = svc.price + 5;
  const pay: PaymentStatus = status === "CANCELLED" ? (i % 2 ? "REFUNDED" : "PENDING") : status === "COMPLETED" ? "PAID" : status === "PENDING" ? "PENDING" : i % 7 === 0 ? "FAILED" : "PAID";
  return {
    id: `ord-${String(10482 + i)}`, number: `ORD-${10482 + i}`, customerId: cus.id, providerId: svc.providerId, serviceId: svc.id, status, amount,
    commission: Math.round(svc.price * rate * 100) / 100, paymentStatus: pay, method: pick(["Card", "bKash", "Nagad", "Cash"] as const),
    createdAt: daysAgo(created), scheduledAt: status === "COMPLETED" || status === "CANCELLED" ? daysAgo(Math.max(0, created - 2)) : daysAhead(between(1, 9)),
    slot: pick(SLOTS), address: `${between(10, 90)}, Road ${between(1, 20)}, ${pick(AREAS)}, Dhaka`, notes: pick(["Please call before arriving.", "Gate code 4521.", "Bring spare parts if needed.", "Second floor, no lift.", ""]),
  };
});

/* --------------------------------- lookups -------------------------------- */
export const getCustomer = (id: string) => CUSTOMERS.find((c) => c.id === id);
export const getProvider = (id: string) => PROVIDERS.find((p) => p.id === id);
export const getBusiness = (id: string) => BUSINESSES.find((b) => b.id === id);
export const getService = (id: string) => SERVICES.find((s) => s.id === id);
export const getOrder = (id: string) => ORDERS.find((o) => o.id === id || o.number === id);
export const getCategory = (id: string) => CATEGORIES.find((c) => c.id === id);
export const ordersOfCustomer = (id: string) => ORDERS.filter((o) => o.customerId === id);
export const ordersOfProvider = (id: string) => ORDERS.filter((o) => o.providerId === id);
export const servicesOfBusiness = (id: string) => SERVICES.filter((s) => s.businessId === id);

/* -------------------------- platform-level aggregates ---------------------- */
export const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
export const REVENUE_TREND = MONTHS.map((label, i) => ({ label, gmv: 18000 + i * 4200 + between(0, 2500), commission: 1900 + i * 480 + between(0, 300), orders: 240 + i * 55 + between(0, 30) }));
export const USER_GROWTH = MONTHS.map((label, i) => ({ label, customers: 120 + i * 38 + between(0, 20), providers: 12 + i * 5 + between(0, 4) }));
