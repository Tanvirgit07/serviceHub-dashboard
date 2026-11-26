/**
 * Backend wiring for the admin console. Each area switches from dummy data to the real API with its own flag,
 * so unfinished areas keep working on dummy data (see .env.example).
 */
export const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const USE_BACKEND_AUTH = process.env.NEXT_PUBLIC_ADMIN_BACKEND_AUTH === "true";
/** Customers, Providers, Staff and Roles pages (Phase 1). */
export const USE_BACKEND_USERS = process.env.NEXT_PUBLIC_ADMIN_BACKEND_USERS === "true";
