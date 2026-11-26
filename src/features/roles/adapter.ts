import { ACTIONS, MODULES, type PermissionMap, type Role } from "@/data/adminUsersData";

/** Role as returned by `GET /admin/roles`. */
export interface ApiRole {
  id: string;
  key: string;
  name: string;
  description: string;
  system: boolean;
  permissions: Partial<Record<string, Partial<Record<string, boolean>>>>;
  userCount: number;
}

/** UI role + the stable `key` (super_admin, support, …) and the member count coming from the API. */
export type RoleView = Role & { key: string; userCount?: number };

export const normalizePermissions = (p: ApiRole["permissions"] | undefined): PermissionMap => {
  const out = {} as PermissionMap;
  for (const m of MODULES) {
    out[m] = {} as PermissionMap[typeof m];
    for (const a of ACTIONS) out[m][a] = p?.[m]?.[a] === true;
  }
  return out;
};

export const toRoleView = (r: ApiRole): RoleView => ({
  id: r.id,
  key: r.key,
  name: r.name,
  description: r.description,
  system: r.system,
  permissions: normalizePermissions(r.permissions),
  userCount: r.userCount,
});

/** Dummy roles already use their key as id. */
export const dummyRoleView = (r: Role): RoleView => ({ ...r, key: r.id });
