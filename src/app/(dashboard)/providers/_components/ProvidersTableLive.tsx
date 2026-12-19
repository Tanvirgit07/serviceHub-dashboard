"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Ban, CheckCircle2, Loader2, RefreshCw, ShoppingBag, UserX, Users, Wrench } from "lucide-react";
import { AdminPage, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { toLiveProvider, type LiveProvider } from "@/features/providers/adapter";
import { useAllProviders } from "@/features/providers/hooks";

/** Providers list backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_USERS=true). */
export default function ProvidersTableLive() {
  const q = useAllProviders();
  const rows = useMemo(() => (q.data ?? []).map(toLiveProvider), [q.data]);

  const header = <PageHeader title="Providers" description="Service professionals and business owners on the marketplace." />;

  if (q.isLoading) {
    return (
      <AdminPage>
        {header}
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
  if (q.isError) {
    return (
      <AdminPage>
        {header}
        <EmptyState icon={Ban} title="Could not load providers" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const active = rows.filter((r) => r.status === "ACTIVE").length;
  const suspended = rows.filter((r) => r.status === "SUSPENDED").length;
  const top = [...rows].sort((a, b) => b.jobs - a.jobs).slice(0, 5);
  const byStatus = (["ACTIVE", "INACTIVE", "SUSPENDED"] as const).map((s) => ({ s, n: rows.filter((r) => r.status === s).length }));

  const columns: Column<LiveProvider>[] = [
    { key: "name", header: "Provider", sortable: true, value: (r) => r.name, render: (r) => <PersonCell name={r.name} sub={r.businessName} avatar={r.avatar} /> },
    { key: "phone", header: "Phone", render: (r) => <span className="text-muted-foreground">{r.phone}</span>, className: "hidden md:table-cell" },
    { key: "services", header: "Services", sortable: true, value: (r) => r.servicesCount, align: "right" },
    { key: "jobs", header: "Orders", sortable: true, value: (r) => r.jobs, align: "right", className: "pr-6 lg:pr-12" },
    { key: "joined", header: "Joined", sortable: true, value: (r) => r.joinedAt, render: (r) => <span className="whitespace-nowrap text-muted-foreground">{new Date(r.joinedAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}</span>, className: "hidden pl-6 lg:table-cell lg:pl-12" },
    { key: "status", header: "Status", align: "right", render: (r) => <StatusBadge status={r.status} /> },
  ];
  const filters: FilterDef<LiveProvider>[] = [
    { key: "status", label: "Status", get: (r) => r.status, options: [{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }, { value: "SUSPENDED", label: "Suspended" }] },
  ];

  return (
    <AdminPage>
      {header}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total providers" value={rows.length} icon={Users} />
        <StatCard label="Active" value={active} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Suspended" value={suspended} icon={UserX} tone="rose" />
        <StatCard label="Orders received" value={rows.reduce((n, r) => n + r.jobs, 0)} icon={ShoppingBag} tone="violet" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3" title="Busiest providers" description="Providers with the most orders">
          {top.length === 0 ? <p className="text-sm text-muted-foreground">No providers yet.</p> : (
            <ul className="space-y-1">
              {top.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/providers/${p.id}`} className="flex items-center gap-4 rounded-md p-2.5 transition-colors hover:bg-muted/50">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${i === 0 ? "bg-amber-400/20 text-amber-600" : "bg-muted text-muted-foreground"}`}>{i + 1}</span>
                    <div className="min-w-0 flex-1"><PersonCell name={p.name} sub={p.businessName} avatar={p.avatar} /></div>
                    <span className="text-base font-extrabold tracking-tight">{p.jobs} <span className="text-sm font-normal text-muted-foreground">orders</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="lg:col-span-2" title="Account status" description="How providers are distributed">
          <ul className="space-y-4">
            {byStatus.map((x) => (
              <li key={x.s}>
                <div className="mb-1.5 flex items-center justify-between text-sm"><span className="font-medium capitalize">{x.s.toLowerCase()}</span><span className="font-bold">{x.n}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${rows.length ? (x.n / rows.length) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <DataTable rows={rows} columns={columns} filters={filters} rowHref={(r) => `/providers/${r.id}`} searchPlaceholder="Search provider or business…" searchText={(r) => `${r.name} ${r.email} ${r.businessName}`}
        empty="No providers yet" toolbar={<span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex"><Wrench className="h-3.5 w-3.5" />Click a row for details</span>} />
    </AdminPage>
  );
}
