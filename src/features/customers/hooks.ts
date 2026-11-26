"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { ApiError } from "@/lib/apiClient";
import { customersApi, type ApiUserStatus } from "./api";

const KEY = ["admin", "customers"] as const;
const errorMessage = (e: unknown) => (e instanceof ApiError || e instanceof Error ? e.message : "Something went wrong");

/** All customers. Disabled (no request is made) while the backend flag is off. */
export const useAllCustomers = () =>
  useQuery({ queryKey: [...KEY, "all"], queryFn: customersApi.listAll, enabled: USE_BACKEND_USERS });

export const useCustomerDetail = (id: string) =>
  useQuery({ queryKey: [...KEY, "detail", id], queryFn: () => customersApi.get(id), enabled: USE_BACKEND_USERS && !!id });

export const useSetCustomerStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: ApiUserStatus; reason?: string }) => customersApi.setStatus(v.id, v.status, v.reason),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success(v.status === "ACTIVE" ? "Customer activated" : v.status === "SUSPENDED" ? "Customer suspended" : "Customer deactivated");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
};

export const useBulkCustomerStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { ids: string[]; status: ApiUserStatus; reason?: string }) => customersApi.bulkStatus(v.ids, v.status, v.reason),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: KEY }); toast.success(`${r.updated} customers updated`); },
    onError: (e) => toast.error(errorMessage(e)),
  });
};

export const useDeleteCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; reason?: string }) => customersApi.remove(v.id, v.reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("Customer deleted"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
};

/** Downloads the CSV produced by the backend. */
export const useExportCustomers = () =>
  useMutation({
    mutationFn: customersApi.exportCsv,
    onSuccess: (csv) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = "customers.csv";
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success("Customers exported");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

export { errorMessage };
