"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/apiClient";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { useRoles } from "@/data/adminUsersStore";
import type { PermissionMap } from "@/data/adminUsersData";
import { dummyRoleView, toRoleView, type RoleView } from "./adapter";
import { rolesApi } from "./api";

export const rolesKey = ["admin", "roles"] as const;
export const staffKey = ["admin", "staff"] as const;

/** Human readable message for a failed API call (server business rules are shown as they are). */
export const apiErrorMessage = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.status === 403 && /not authorized/i.test(e.message)) return "You do not have permission to do this.";
    return e.message || "Something went wrong";
  }
  return e instanceof Error ? e.message : "Something went wrong";
};

/**
 * Roles for the Staff + Roles pages.
 * Flag OFF → the localStorage dummy roles (no network). Flag ON → `GET /admin/roles`.
 */
export function useRoleList() {
  const [dummy, setDummy] = useRoles();
  const query = useQuery({ queryKey: rolesKey, queryFn: async () => (await rolesApi.list()).map(toRoleView), enabled: USE_BACKEND_USERS });
  const dummyViews = useMemo(() => dummy.map(dummyRoleView), [dummy]);
  return {
    roles: (USE_BACKEND_USERS ? query.data ?? [] : dummyViews) as RoleView[],
    isLoading: USE_BACKEND_USERS && query.isLoading,
    error: USE_BACKEND_USERS ? (query.error as Error | null) : null,
    refetch: query.refetch,
    setDummy,
  };
}

export function useRoleMutations() {
  const qc = useQueryClient();
  const done = () => { void qc.invalidateQueries({ queryKey: rolesKey }); void qc.invalidateQueries({ queryKey: staffKey }); };
  return {
    create: useMutation({ mutationFn: (dto: { name: string; description?: string; copyFromId?: string }) => rolesApi.create(dto), onSuccess: done }),
    updatePermissions: useMutation({ mutationFn: ({ id, permissions }: { id: string; permissions: PermissionMap }) => rolesApi.update(id, { permissions }), onSuccess: done }),
    remove: useMutation({ mutationFn: (id: string) => rolesApi.remove(id), onSuccess: done }),
  };
}
