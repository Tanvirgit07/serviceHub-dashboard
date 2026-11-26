import type { ApiProvider } from "./api";

/**
 * Plan, verification, rating and earnings do not exist in the backend yet (Phases 4, 7, 8, 11), so the live
 * Providers screens simply do not show them. Only fields the API really returns are mapped here.
 */
export interface LiveProvider {
  id: string; name: string; email: string; phone: string; avatar: string; status: ApiProvider["status"];
  businessName: string; businessAddress: string; servicesCount: number; jobs: number; joinedAt: string; lastActive: string;
}

export const toLiveProvider = (p: ApiProvider): LiveProvider => ({
  id: p.id,
  name: p.name,
  email: p.email,
  phone: p.phone ?? "—",
  avatar: p.avatarUrl ?? "",
  status: p.status,
  businessName: p.businessName ?? "No business profile",
  businessAddress: p.businessAddress ?? "—",
  servicesCount: p.servicesCount,
  jobs: p.ordersCount,
  joinedAt: p.createdAt,
  lastActive: p.lastActiveAt ?? p.createdAt,
});
