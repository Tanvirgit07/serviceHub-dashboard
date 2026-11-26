import type { AdminUser } from "@/data/adminUsersData";

/** Staff member as returned by `GET /admin/staff`. */
export interface ApiStaff {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  status: "ACTIVE" | "INACTIVE" | "INVITED";
  roleId: string | null;
  roleKey: string | null;
  roleName: string | null;
  twoFactorEnabled: boolean;
  lastActiveAt: string | null;
  createdAt: string;
}

/** UI admin user + the role key (so "is this a super admin?" no longer depends on the role id). */
export type AdminUserView = AdminUser & { roleKey?: string };

export const toAdminUser = (s: ApiStaff): AdminUserView => ({
  id: s.id,
  name: s.name,
  email: s.email,
  roleId: s.roleId ?? "",
  roleKey: s.roleKey ?? undefined,
  status: s.status,
  twoFA: s.twoFactorEnabled,
  lastLogin: s.lastActiveAt ?? "",
  createdAt: s.createdAt,
  avatar: s.avatarUrl ?? "",
});

export const isSuperAdmin = (u: AdminUserView) => (u.roleKey ?? u.roleId) === "super_admin";

/** Link an invited person opens to choose their password (the website hosts the reset page). */
export const inviteLink = (token: string) =>
  `${(process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000").replace(/\/+$/, "")}/reset-password?token=${token}`;
