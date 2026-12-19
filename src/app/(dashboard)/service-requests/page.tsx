"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, PageHeader, Panel, StatusBadge, money } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/apiClient";

interface AdminServiceRequest {
  id: string;
  number: string;
  title: string;
  categoryName: string | null;
  description: string;
  area: string;
  budget: number | null;
  urgency: string;
  status: string;
  offersCount: number;
  orderId: string | null;
  customer: { id: string; name: string; email: string };
  expiresAt: string;
  createdAt: string;
}

export default function AdminServiceRequestsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const q = useQuery({
    queryKey: ["admin", "service-requests", search],
    queryFn: () => api.list<AdminServiceRequest>("/admin/service-requests", { search: search.trim() || undefined, limit: 50 }),
  });
  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/service-requests/${id}`),
    onSuccess: () => {
      toast.success("Service request deleted");
      qc.invalidateQueries({ queryKey: ["admin", "service-requests"] });
    },
    onError: (e: Error) => toast.error(e.message || "Could not delete request"),
  });

  const rows = q.data?.data ?? [];

  return (
    <AdminPage>
      <PageHeader
        title="Customer Service Requests"
        description="Monitor custom service requests posted by customers and remove spam if needed."
      />

      <Panel title="Requests" description="All customer-posted service requests">
        <div className="mb-4 max-w-sm">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, number, area..." className="pl-9" />
          </div>
        </div>

        {q.isLoading ? (
          <div className="space-y-3 py-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No service requests found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3 text-right">Budget</th>
                  <th className="px-4 py-3 text-center">Offers</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-border/50 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{r.title}</p>
                      <p className="text-xs text-muted-foreground">{r.number}{r.categoryName ? ` · ${r.categoryName}` : ""}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{r.customer.name}</p>
                      <p className="text-xs text-muted-foreground">{r.customer.email}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{r.area}</td>
                    <td className="px-4 py-3 text-right font-medium">{r.budget !== null ? money(r.budget) : "—"}</td>
                    <td className="px-4 py-3 text-center">{r.offersCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status === "OPEN" ? "PENDING" : r.status} label={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {r.orderId && (
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/orders/${r.orderId}`}>Order</Link>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-600 hover:text-rose-700"
                          disabled={del.isPending}
                          onClick={() => del.mutate(r.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </AdminPage>
  );
}
