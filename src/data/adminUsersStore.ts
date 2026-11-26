"use client";

import { useCallback, useEffect, useState } from "react";
import { ADMIN_USERS, ROLES, type AdminUser, type Role } from "./adminUsersData";

function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(key); if (raw) setValue(JSON.parse(raw) as T); } catch { /* ignore */ }
    setReady(true);
  }, [key]);
  const set = useCallback((next: T | ((p: T) => T)) => {
    setValue((prev) => {
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ }
      return v;
    });
  }, [key]);
  return [value, set, ready] as const;
}

export const useAdminUsers = () => usePersisted<AdminUser[]>("sh_admin_users_v1", ADMIN_USERS);
export const useRoles = () => usePersisted<Role[]>("sh_admin_roles_v1", ROLES);

/** Generic per-entity patch store (status overrides etc.) shared by list + detail pages. */
export function usePatches<T extends object>(key: string) {
  const [patches, setPatches, ready] = usePersisted<Record<string, Partial<T>>>(key, {});
  const patch = useCallback((ids: string | string[], p: Partial<T>) => {
    const list = Array.isArray(ids) ? ids : [ids];
    setPatches((prev) => { const n = { ...prev }; list.forEach((id) => { n[id] = { ...n[id], ...p }; }); return n; });
  }, [setPatches]);
  return { patches, patch, ready };
}

export function usePersistedState<T>(key: string, initial: T) { return usePersisted<T>(key, initial); }
