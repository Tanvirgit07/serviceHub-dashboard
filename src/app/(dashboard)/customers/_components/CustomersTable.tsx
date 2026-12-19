"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, CheckCircle2, Download, Loader2, RefreshCw, Users, UserCheck, UserX, Wallet } from "lucide-react";
import Link from "next/link";
import { Crown, MapPin } from "lucide-react";
import { AdminPage, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { CUSTOMERS, type Customer, type UserStatus } from "@/data/adminData";
import { usePatches } from "@/data/adminUsersStore";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { toCustomer } from "@/features/customers/adapter";
import { useAllCustomers, useBulkCustomerStatus, useExportCustomers } from "@/features/customers/hooks";

export default function CustomersTable() {
  const { patches, patch } = usePatches<{ status: UserStatus | "DELETED" }>("sh_customer_patches_v1");
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState<null | "SUSPENDED" | "ACTIVE">(null);

  // Backend mode (NEXT_PUBLIC_ADMIN_BACKEND_USERS=true) reads the API; otherwise the dummy data + local patches below.
  const live = useAllCustomers();
  const bulkMutation = useBulkCustomerStatus();
  const exportMutation = useExportCustomers();

  const rows = useMemo(
    () => USE_BACKEND_USERS
      ? (live.data ?? []).map(toCustomer)
      : CUSTOMERS.map((c) => ({ ...c, status: (patches[c.id]?.status ?? c.status) as UserStatus | "DELETED" })).filter((c) => c.status !== "DELETED") as Customer[],
    [patches, live.data]
  );
  const cities = Array.from(new Set(rows.map((c) => c.city).filter((c) => c !== "—")));

  const columns: Column<Customer>[] = [
    { key: "name", header: "Customer", sortable: true, value: (r) => r.name, render: (r) => <PersonCell name={r.name} sub={r.email} avatar={r.avatar} /> },
    { key: "phone", header: "Phone", render: (r) => <span className="text-muted-foreground">{r.phone}</span>, className: "hidden md:table-cell" },
    { key: "city", header: "City", value: (r) => r.city, sortable: true, className: "hidden md:table-cell" },
    { key: "orders", header: "Orders", value: (r) => r.orders, sortable: true, align: "right" },
    { key: "spent", header: "Total spent", value: (r) => r.spent, sortable: true, align: "right", render: (r) => <span className="font-semibold">{money(r.spent)}</span>, className: "pr-6 lg:pr-12" },
    { key: "joined", header: "Joined", value: (r) => r.joinedAt, sortable: true, render: (r) => <span className="whitespace-nowrap text-muted-foreground">{shortDate(r.joinedAt)}</span>, className: "hidden pl-6 lg:table-cell lg:pl-12" },
    { key: "status", header: "Status", align: "right", render: (r) => <div className="flex justify-end"><StatusBadge status={r.status} /></div> },
  ];
  const filters: FilterDef<Customer>[] = [
    { key: "status", label: "Status", get: (r) => r.status, options: [{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }, { value: "SUSPENDED", label: "Suspended" }] },
    { key: "city", label: "City", get: (r) => r.city, options: cities.map((c) => ({ value: c, label: c })) },
  ];

  const exportCsv = () => {
    if (USE_BACKEND_USERS) return exportMutation.mutate();
    const csv = ["Name,Email,Phone,City,Orders,Spent,Status", ...rows.map((r) => [r.name, r.email, r.phone, r.city, r.orders, r.spent, r.status].join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "customers.csv"; a.click();
    toast.success("Customers exported");
  };

  const topSpenders = [...rows].sort((a, b) => b.spent - a.spent).slice(0, 5);
  const byCity = cities.map((c) => ({ c, n: rows.filter((r) => r.city === c).length })).sort((a, b) => b.n - a.n).slice(0, 5);
  const maxCity = Math.max(1, ...byCity.map((x) => x.n));
  const counts = { total: rows.length, active: rows.filter((r) => r.status === "ACTIVE").length, suspended: rows.filter((r) => r.status === "SUSPENDED").length, spent: rows.reduce((s, r) => s + r.spent, 0) };

  if (USE_BACKEND_USERS && live.isLoading) {
    return (
      <AdminPage>
        <PageHeader title="Customers" description="Everyone who books services on the platform." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-3" />
          <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-2" />
        </div>
        <div className="h-80 animate-pulse rounded-md border border-border/80 bg-card" />
      </AdminPage>
    );
  }
  if (USE_BACKEND_USERS && live.isError) {
    return (
      <AdminPage>
        <PageHeader title="Customers" description="Everyone who books services on the platform." />
        <EmptyState icon={Ban} title="Could not load customers" description={live.error instanceof Error ? live.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => live.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  return (
    <AdminPage>
      <PageHeader title="Customers" description="Everyone who books services on the platform." actions={<Button variant="outline" disabled={exportMutation.isPending} className="h-11 gap-2 rounded-md px-5 text-sm font-semibold" onClick={exportCsv}>{exportMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Export CSV</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total customers" value={counts.total} icon={Users} />
        <StatCard label="Active" value={counts.active} icon={UserCheck} tone="emerald" />
        <StatCard label="Suspended" value={counts.suspended} icon={UserX} tone="rose" />
        <StatCard label="Lifetime spend" value={money(counts.spent)} icon={Wallet} tone="violet" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3" title="Top customers" description="Highest lifetime spend on the platform">
          <ul className="space-y-1">
            {topSpenders.map((c, i) => (
              <li key={c.id}>
                <Link href={`/customers/${c.id}`} className="group flex items-center gap-4 rounded-md p-2.5 transition-colors hover:bg-muted/50">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${i === 0 ? "bg-amber-400/20 text-amber-600" : "bg-muted text-muted-foreground"}`}>{i === 0 ? <Crown className="h-4 w-4" /> : i + 1}</span>
                  <div className="min-w-0 flex-1"><PersonCell name={c.name} sub={`${c.orders} orders · ${c.city}`} avatar={c.avatar} /></div>
                  <span className="text-base font-extrabold tracking-tight">{money(c.spent)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-2" title="Customers by city" description="Where your customers live">
          <ul className="space-y-4">
            {byCity.map((x) => (
              <li key={x.c}>
                <div className="mb-1.5 flex items-center justify-between text-sm"><span className="inline-flex items-center gap-2 font-medium"><MapPin className="h-4 w-4 text-muted-foreground" />{x.c}</span><span className="font-bold">{x.n}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.n / maxCity) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <DataTable
        rows={rows} columns={columns} filters={filters} selectable onSelectionChange={setSelected} rowHref={(r) => `/customers/${r.id}`}
        searchPlaceholder="Search name, email or phone…" searchText={(r) => `${r.name} ${r.email} ${r.phone} ${r.city}`} empty={USE_BACKEND_USERS ? "No customers yet" : undefined}
        toolbar={selected.length > 0 && (
          <>
            <Button variant="outline" className="h-12 rounded-md" onClick={() => setBulk("ACTIVE")}><CheckCircle2 className="h-4 w-4" />Activate ({selected.length})</Button>
            <Button variant="destructive" className="h-12 rounded-md" onClick={() => setBulk("SUSPENDED")}><Ban className="h-4 w-4" />Suspend ({selected.length})</Button>
          </>
        )}
      />
      <ConfirmDialog
        open={bulk !== null} onOpenChange={(o) => !o && setBulk(null)} destructive={bulk === "SUSPENDED"}
        title={bulk === "SUSPENDED" ? `Suspend ${selected.length} customers?` : `Activate ${selected.length} customers?`}
        description={bulk === "SUSPENDED" ? "They will not be able to place new bookings until reactivated." : "They will regain access to bookings."}
        confirmLabel={bulk === "SUSPENDED" ? "Suspend" : "Activate"}
        onConfirm={() => {
          if (USE_BACKEND_USERS) bulkMutation.mutate({ ids: selected, status: bulk as UserStatus });
          else { patch(selected, { status: bulk as UserStatus }); toast.success(`${selected.length} customers updated`); }
          setSelected([]);
        }}
      />
    </AdminPage>
  );
}
