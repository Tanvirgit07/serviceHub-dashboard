"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { useAdminUsers } from "@/data/adminUsersStore";
import { rolesKey, staffKey } from "@/features/roles/hooks";
import { toAdminUser, type AdminUserView } from "./adapter";
import { staffApi } from "./api";

/**
 * Admin users for the Staff page.
 * Flag OFF → the localStorage dummy list (no network). Flag ON → `GET /admin/staff` (all pages, capped at 500).
 */
export function useStaffList() {
  const [dummy, setDummy] = useAdminUsers();
  const query = useQuery({ queryKey: staffKey, queryFn: async () => (await staffApi.listAll()).map(toAdminUser), enabled: USE_BACKEND_USERS });
  const dummyViews = useMemo(() => dummy as AdminUserView[], [dummy]);
  return {
    users: (USE_BACKEND_USERS ? query.data ?? [] : dummyViews) as AdminUserView[],
    isLoading: USE_BACKEND_USERS && query.isLoading,
    error: USE_BACKEND_USERS ? (query.error as Error | null) : null,
    refetch: query.refetch,
    dummy,
    setDummy,
  };
}

export function useStaffMutations() {
  const qc = useQueryClient();
  const done = () => { void qc.invalidateQueries({ queryKey: staffKey }); void qc.invalidateQueries({ queryKey: rolesKey }); };
  return {
    invite: useMutation({ mutationFn: staffApi.invite, onSuccess: done }),
    update: useMutation({ mutationFn: ({ id, ...dto }: { id: string; name?: string; roleId?: string; status?: "ACTIVE" | "INACTIVE" }) => staffApi.update(id, dto), onSuccess: done }),
    resendInvite: useMutation({ mutationFn: (id: string) => staffApi.resendInvite(id), onSuccess: done }),
    remove: useMutation({ mutationFn: (id: string) => staffApi.remove(id), onSuccess: done }),
  };
}
