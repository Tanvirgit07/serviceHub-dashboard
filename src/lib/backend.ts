/**
 * Backend wiring for the admin console. Each area switches from dummy data to the real API with its own flag,
 * so unfinished areas keep working on dummy data (see .env.example).
 */
export const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const USE_BACKEND_AUTH = process.env.NEXT_PUBLIC_ADMIN_BACKEND_AUTH === "true";
/** Customers, Providers, Staff and Roles pages (Phase 1). */
export const USE_BACKEND_USERS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_USERS === "true";
/** Audit logs page (Phase 2). */
export const USE_BACKEND_AUDIT = process.env.NEXT_PUBLIC_ADMIN_BACKEND_AUDIT === "true";
/** Settings page (Phase 2). */
export const USE_BACKEND_SETTINGS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_SETTINGS === "true";
/** Categories page (Phase 3). */
export const USE_BACKEND_CATEGORIES = process.env.NEXT_PUBLIC_ADMIN_BACKEND_CATEGORIES === "true";
/** Businesses and Verifications pages (Phase 4). */
export const USE_BACKEND_BUSINESSES = process.env.NEXT_PUBLIC_ADMIN_BACKEND_BUSINESSES === "true";
/** Services, Service details and Moderation pages (Phase 5). */
export const USE_BACKEND_SERVICES = process.env.NEXT_PUBLIC_ADMIN_BACKEND_SERVICES === "true";
/** Orders & Bookings pages (Phase 6). */
export const USE_BACKEND_ORDERS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_ORDERS === "true";
/** Payments, Refunds, Commissions, Payouts pages (Phase 7). */
export const USE_BACKEND_PAYMENTS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_PAYMENTS === "true";
/** Reviews page (Phase 8). */
export const USE_BACKEND_REVIEWS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_REVIEWS === "true";
/** Notification bell + broadcast page (Phase 9). */
export const USE_BACKEND_NOTIFICATIONS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_NOTIFICATIONS === "true";
