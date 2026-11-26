import { api } from "@/lib/apiClient";
import type { PermissionMap } from "@/data/adminUsersData";
import type { ApiRole } from "./adapter";

export const rolesApi = {
  list: () => api.get<ApiRole[]>("/admin/roles"),
  create: (dto: { name: string; description?: string; copyFromId?: string; permissions?: PermissionMap }) => api.post<ApiRole>("/admin/roles", dto),
  update: (id: string, dto: { name?: string; description?: string; permissions?: PermissionMap }) => api.patch<ApiRole>(`/admin/roles/${id}`, dto),
  remove: (id: string) => api.delete<null>(`/admin/roles/${id}`),
};
