/** Admin staff + roles & permission matrix (dummy). */

export const MODULES = [
  "Customers", "Providers", "Businesses", "Services", "Orders", "Payments", "Disputes", "Reviews", "Support", "Reports", "Settings", "Staff",
] as const;
export type ModuleName = (typeof MODULES)[number];
export const ACTIONS = ["view", "create", "edit", "delete", "approve"] as const;
export type ActionName = (typeof ACTIONS)[number];
export type PermissionMap = Record<ModuleName, Record<ActionName, boolean>>;

export interface Role { id: string; name: string; description: string; system: boolean; permissions: PermissionMap }

function build(rule: (m: ModuleName, a: ActionName) => boolean): PermissionMap {
  const out = {} as PermissionMap;
  for (const m of MODULES) {
    out[m] = {} as Record<ActionName, boolean>;
    for (const a of ACTIONS) out[m][a] = rule(m, a);
  }
  return out;
}

export const ROLES: Role[] = [
  { id: "super_admin", name: "Super Admin", description: "Full access to every module including settings and staff.", system: true, permissions: build(() => true) },
  { id: "admin", name: "Admin", description: "Manage marketplace operations. No staff or settings changes.", system: true,
    permissions: build((m, a) => !(m === "Staff" || m === "Settings") || a === "view") },
  { id: "support", name: "Support", description: "Handle customers, tickets and disputes.", system: true,
    permissions: build((m, a) => (["Customers", "Support", "Disputes", "Orders", "Reviews"].includes(m) && (a === "view" || a === "edit")) || (m === "Providers" && a === "view")) },
  { id: "finance", name: "Finance", description: "Payments, refunds, payouts and reports.", system: true,
    permissions: build((m, a) => (["Payments", "Reports"].includes(m) && a !== "delete") || (["Orders", "Providers"].includes(m) && a === "view")) },
  { id: "moderator", name: "Moderator", description: "Approve services, businesses and moderate reviews.", system: true,
    permissions: build((m, a) => (["Services", "Businesses", "Reviews"].includes(m) && a !== "delete") || (m === "Providers" && a === "view")) },
];

export type AdminUserStatus = "ACTIVE" | "INACTIVE" | "INVITED";
export interface AdminUser {
  id: string; name: string; email: string; roleId: string; status: AdminUserStatus; twoFA: boolean; lastLogin: string; createdAt: string; avatar: string;
}

export const ADMIN_USERS: AdminUser[] = [
  { id: "adm-1", name: "Tanvir Ahmed", email: "admin@servicehub.com", roleId: "super_admin", status: "ACTIVE", twoFA: true, lastLogin: "2026-11-26T09:12:00Z", createdAt: "2025-01-10", avatar: "https://i.pravatar.cc/150?img=68" },
  { id: "adm-2", name: "Nusrat Jahan", email: "support@servicehub.com", roleId: "support", status: "ACTIVE", twoFA: true, lastLogin: "2026-11-26T08:40:00Z", createdAt: "2025-03-02", avatar: "https://i.pravatar.cc/150?img=47" },
  { id: "adm-3", name: "Rakib Hasan", email: "rakib@servicehub.com", roleId: "admin", status: "ACTIVE", twoFA: true, lastLogin: "2026-11-25T17:25:00Z", createdAt: "2025-04-18", avatar: "https://i.pravatar.cc/150?img=12" },
  { id: "adm-4", name: "Farzana Akter", email: "farzana@servicehub.com", roleId: "finance", status: "ACTIVE", twoFA: false, lastLogin: "2026-11-24T14:05:00Z", createdAt: "2025-06-09", avatar: "https://i.pravatar.cc/150?img=32" },
  { id: "adm-5", name: "Imtiaz Karim", email: "imtiaz@servicehub.com", roleId: "moderator", status: "ACTIVE", twoFA: false, lastLogin: "2026-11-23T11:50:00Z", createdAt: "2025-08-21", avatar: "https://i.pravatar.cc/150?img=15" },
  { id: "adm-6", name: "Sadia Rahman", email: "sadia@servicehub.com", roleId: "support", status: "INACTIVE", twoFA: false, lastLogin: "2026-09-02T10:00:00Z", createdAt: "2025-09-14", avatar: "https://i.pravatar.cc/150?img=44" },
  { id: "adm-7", name: "Mehedi Hasan", email: "mehedi@servicehub.com", roleId: "moderator", status: "INVITED", twoFA: false, lastLogin: "", createdAt: "2026-11-24", avatar: "" },
];
