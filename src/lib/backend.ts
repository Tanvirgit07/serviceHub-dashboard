/**
 * Backend wiring for the admin console. Each area switches from dummy data to the real API with its own flag,
 * so unfinished areas keep working on dummy data (see .env.example).
 */
export const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const USE_BACKEND_AUTH = process.env.NEXT_PUBLIC_ADMIN_BACKEND_AUTH !== "false";
/** Customers, Providers, Staff and Roles pages (Phase 1). */
export const USE_BACKEND_USERS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_USERS !== "false";
/** Audit logs page (Phase 2). */
export const USE_BACKEND_AUDIT = process.env.NEXT_PUBLIC_ADMIN_BACKEND_AUDIT !== "false";
/** Settings page (Phase 2). */
export const USE_BACKEND_SETTINGS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_SETTINGS !== "false";
/** Categories page (Phase 3). */
export const USE_BACKEND_CATEGORIES = process.env.NEXT_PUBLIC_ADMIN_BACKEND_CATEGORIES !== "false";
/** Businesses and Verifications pages (Phase 4). */
export const USE_BACKEND_BUSINESSES = process.env.NEXT_PUBLIC_ADMIN_BACKEND_BUSINESSES !== "false";
/** Services, Service details and Moderation pages (Phase 5). */
export const USE_BACKEND_SERVICES = process.env.NEXT_PUBLIC_ADMIN_BACKEND_SERVICES !== "false";
/** Orders & Bookings pages (Phase 6). */
export const USE_BACKEND_ORDERS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_ORDERS !== "false";
/** Payments, Refunds, Commissions, Payouts pages (Phase 7). */
export const USE_BACKEND_PAYMENTS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_PAYMENTS !== "false";
/** Reviews page (Phase 8). */
export const USE_BACKEND_REVIEWS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_REVIEWS !== "false";
/** Notification bell + broadcast page (Phase 9). */
export const USE_BACKEND_NOTIFICATIONS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_NOTIFICATIONS !== "false";
/** Support tickets + Disputes pages (Phase 10). */
export const USE_BACKEND_SUPPORT = process.env.NEXT_PUBLIC_ADMIN_BACKEND_SUPPORT !== "false";
/** Subscriptions page: plans, subscriptions, subscription invoices (Phase 11). */
export const USE_BACKEND_SUBSCRIPTIONS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_SUBSCRIPTIONS !== "false";
/** Overview and Reports pages: real aggregates instead of the generated demo numbers (Phase 12). */
export const USE_BACKEND_ANALYTICS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_ANALYTICS !== "false";
