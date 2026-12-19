"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Ban, CheckCircle2, Clock, Loader2, PauseCircle, RefreshCw, ShieldAlert, Sparkles, Star, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, EmptyState, PageHeader, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { FilterPills } from "../../_market/parts";
import type { ApiAdminServiceRow, ApiServiceStatus } from "@/features/services/api";
import { FLAG_LABEL } from "@/features/services/adapter";
import { useAdminServices } from "@/features/services/hooks";

type Tab = "ALL" | "PUBLISHED" | "PENDING_APPROVAL" | "SUSPENDED";
const providerName = (s: ApiAdminServiceRow) => s.provider.businessName ?? s.provider.name;

const columns: Column<ApiAdminServiceRow>[] = [
  {
    key: "title", header: "Service", sortable: true, value: (s) => s.title,
    render: (s) => (
      <div className="flex min-w-0 items-center gap-3.5">
        {s.image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={s.image} alt="" className="h-14 w-14 shrink-0 rounded-md object-cover" />
          : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"><Store className="h-5 w-5" /></span>}
        <div className="min-w-0"><p className="truncate text-sm font-bold">{s.title}</p><p className="truncate text-sm text-muted-foreground">{s.subCategory?.name ?? "—"}</p></div>
      </div>
    ),
  },
  { key: "category", header: "Category", sortable: true, value: (s) => s.category?.name ?? "—", render: (s) => <span className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold">{s.category?.name ?? "—"}</span> },
  { key: "provider", header: "Provider", render: (s) => <span className="text-sm font-medium">{providerName(s)}</span> },
  { key: "price", header: "Price", sortable: true, value: (s) => s.price, align: "right", render: (s) => <span className="text-base font-bold">{money(s.price)}</span> },
  { key: "orders", header: "Orders", sortable: true, value: (s) => s.ordersCount, align: "right", render: (s) => <span className="text-sm font-semibold">{s.ordersCount}</span> },
  { key: "rating", header: "Rating", sortable: true, value: (s) => s.ratingAvg, align: "right", render: (s) => <span className="inline-flex items-center gap-1 text-sm font-semibold"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{s.ratingAvg.toFixed(1)}</span> },
  {
    key: "status", header: "Status", value: (s) => s.status, sortable: true, align: "right",
    render: (s) => (
      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-1.5">{s.isFeatured && <Sparkles className="h-4 w-4 text-primary" aria-label="Featured" />}<StatusBadge status={s.status} /></div>
        {s.flagType && s.status !== "PUBLISHED" && <span className="text-xs text-muted-foreground">{FLAG_LABEL[s.flagType] ?? s.flagType}</span>}
      </div>
    ),
  },
];

/** Services backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_SERVICES=true). */
export default function ServicesLive() {
  const q = useAdminServices();
  const [tab, setTab] = useState<Tab>("ALL");
  const all = useMemo(() => q.data?.rows ?? [], [q.data]);
  const counts = q.data?.counts ?? {};

  const header = <PageHeader title="Services" description="All services listed by providers across the marketplace."
    actions={<Button asChild className="h-11 gap-2 rounded-md px-5 font-semibold"><Link href="/moderation"><ShieldAlert className="h-4 w-4" />Open moderation queue</Link></Button>} />;
  if (q.isLoading) {
    return (
      <AdminPage>
        {header}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="h-14 animate-pulse rounded-md border border-border/80 bg-card" />
        <div className="h-80 animate-pulse rounded-md border border-border/80 bg-card" />
      </AdminPage>
    );
  }
  if (q.isError) {
    return (
      <AdminPage>{header}
        <EmptyState icon={Ban} title="Could not load services" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const n = (s: ApiServiceStatus) => counts[s] ?? 0;
  const total = (Object.keys(counts) as ApiServiceStatus[]).reduce((a, k) => a + n(k), 0) || all.length;
  const rows = tab === "ALL" ? all : all.filter((s) => s.status === tab);
  const rated = all.filter((s) => s.ratingCount > 0);
  const avgRating = rated.reduce((a, s) => a + s.ratingAvg, 0) / Math.max(1, rated.length);
  const uniq = (m: Map<string, string>) => Array.from(m, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  const filters: FilterDef<ApiAdminServiceRow>[] = [
    { key: "category", label: "Category", get: (s) => s.category?.name ?? "—", options: uniq(new Map(all.map((s) => [s.category?.name ?? "—", s.category?.name ?? "—"]))) },
    { key: "provider", label: "Provider", get: (s) => s.provider.businessId ?? s.provider.id, options: uniq(new Map(all.map((s) => [s.provider.businessId ?? s.provider.id, providerName(s)]))) },
  ];

  return (
    <AdminPage>
      {header}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total services" value={total} icon={Store} hint={rated.length ? `${avgRating.toFixed(1)} avg. rating` : undefined} />
        <StatCard label="Published" value={n("PUBLISHED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Pending approval" value={n("PENDING_APPROVAL")} icon={Clock} tone="amber" hint="need review" />
        <StatCard label="Suspended" value={n("SUSPENDED")} icon={PauseCircle} tone="rose" />
      </div>

      <FilterPills<Tab> value={tab} onChange={setTab} items={[
        { value: "ALL", label: "All", count: total }, { value: "PUBLISHED", label: "Published", count: n("PUBLISHED") },
        { value: "PENDING_APPROVAL", label: "Pending approval", count: n("PENDING_APPROVAL") }, { value: "SUSPENDED", label: "Suspended", count: n("SUSPENDED") },
      ]} />

      <DataTable key={tab} rows={rows} columns={columns} filters={filters} rowHref={(s) => `/services/${s.id}`} empty="No services found"
        searchPlaceholder="Search service, category, provider…" searchText={(s) => `${s.title} ${s.category?.name ?? ""} ${s.subCategory?.name ?? ""} ${providerName(s)} ${s.provider.name}`} />
    </AdminPage>
  );
}
