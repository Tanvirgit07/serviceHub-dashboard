"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Ban, Building2, CheckCircle2, Clock, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import type { ApiBusinessRow } from "@/features/businesses/api";
import { useBusinesses } from "@/features/businesses/hooks";

const uniq = (xs: string[]) => Array.from(new Set(xs)).sort().map((v) => ({ value: v, label: v }));
const catName = (b: ApiBusinessRow) => b.category?.name ?? "—";

const columns: Column<ApiBusinessRow>[] = [
  { key: "name", header: "Business", sortable: true, value: (b) => b.businessName, render: (b) => <PersonCell name={b.businessName} sub={b.owner.email} avatar={b.logoUrl ?? undefined} /> },
  { key: "owner", header: "Owner", render: (b) => <span className="text-xs font-medium">{b.owner.name}</span> },
  { key: "category", header: "Category", sortable: true, value: catName },
  { key: "city", header: "City", value: (b) => b.city ?? "—" },
  { key: "services", header: "Services", sortable: true, value: (b) => b.servicesCount, align: "right" },
  { key: "status", header: "Status", sortable: true, value: (b) => b.status, render: (b) => <StatusBadge status={b.status} /> },
];

/** Businesses backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_BUSINESSES=true). */
export default function BusinessesLive() {
  const q = useBusinesses();
  const rows = useMemo(() => q.data ?? [], [q.data]);

  const header = <PageHeader title="Businesses" description="Every business registered on the marketplace, with verification status." />;
  if (q.isLoading) {
    return (
      <AdminPage>
        {header}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="h-64 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-3" />
          <div className="h-64 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-2" />
        </div>
        <div className="h-80 animate-pulse rounded-md border border-border/80 bg-card" />
      </AdminPage>
    );
  }
  if (q.isError) {
    return (
      <AdminPage>{header}
        <EmptyState icon={Ban} title="Could not load businesses" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const count = (s: ApiBusinessRow["status"]) => rows.filter((b) => b.status === s).length;
  const pending = rows.filter((b) => b.status === "PENDING").slice(0, 4);
  const cats = Array.from(new Set(rows.map(catName))).map((c) => ({ c, n: rows.filter((b) => catName(b) === c).length })).sort((a, b) => b.n - a.n).slice(0, 5);
  const maxCat = Math.max(1, ...cats.map((x) => x.n));
  const filters: FilterDef<ApiBusinessRow>[] = [
    { key: "status", label: "Status", get: (b) => b.status, options: ["VERIFIED", "PENDING", "REJECTED", "SUSPENDED"].map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() })) },
    { key: "category", label: "Category", get: catName, options: uniq(rows.map(catName)) },
    { key: "city", label: "City", get: (b) => b.city ?? "—", options: uniq(rows.map((b) => b.city ?? "—")) },
  ];

  return (
    <AdminPage>
      <PageHeader title="Businesses" description="Every business registered on the marketplace, with verification status."
        actions={<Button asChild className="h-11 gap-2 rounded-md px-5 text-sm font-semibold"><Link href="/verifications"><ShieldCheck className="h-4 w-4" />Verification requests</Link></Button>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total businesses" value={rows.length} icon={Building2} />
        <StatCard label="Verified" value={count("VERIFIED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Awaiting review" value={count("PENDING")} icon={Clock} tone="amber" />
        <StatCard label="Suspended / rejected" value={count("SUSPENDED") + count("REJECTED")} icon={Ban} tone="rose" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3" title="Needs your attention" description="Businesses waiting for verification" action={<Button asChild variant="outline" className="h-9 rounded-md text-xs"><Link href="/verifications">Open queue</Link></Button>}>
          {pending.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">All caught up — nothing is waiting.</p> : (
            <ul className="space-y-1">
              {pending.map((b) => (
                <li key={b.id}>
                  <Link href={`/businesses/${b.id}`} className="flex items-center gap-4 rounded-md p-2.5 transition-colors hover:bg-muted/50">
                    <div className="min-w-0 flex-1"><PersonCell name={b.businessName} sub={`${catName(b)} · ${b.city ?? "—"}`} avatar={b.logoUrl ?? undefined} /></div>
                    <span className="hidden text-xs text-muted-foreground sm:block">Registered {shortDate(b.createdAt)}</span>
                    <StatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="lg:col-span-2" title="By category" description="Where businesses operate">
          {cats.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No businesses yet.</p> : (
            <ul className="space-y-4">
              {cats.map((x) => (
                <li key={x.c}>
                  <div className="mb-1.5 flex items-center justify-between text-sm"><span className="font-medium">{x.c}</span><span className="font-bold">{x.n}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.n / maxCat) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <DataTable rows={rows} columns={columns} filters={filters} rowHref={(b) => `/businesses/${b.id}`}
        searchPlaceholder="Search by business, owner, email…" empty="No businesses yet"
        searchText={(b) => `${b.businessName} ${b.owner.email} ${b.owner.name} ${catName(b)}`} />
    </AdminPage>
  );
}
