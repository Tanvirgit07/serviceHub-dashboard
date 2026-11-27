"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Clock, PauseCircle, ShieldAlert, Star, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, PageHeader, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { CATEGORIES, PROVIDERS, SERVICES, getBusiness, getProvider, type Service } from "@/data/adminData";
import { FilterPills } from "../../_market/parts";
import { USE_BACKEND_SERVICES } from "@/lib/backend";
import ServicesLive from "./ServicesLive";

const columns: Column<Service>[] = [
  {
    key: "title", header: "Service", sortable: true, value: (s) => s.title,
    render: (s) => (
      <div className="flex min-w-0 items-center gap-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.image} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
        <div className="min-w-0"><p className="truncate text-sm font-bold">{s.title}</p><p className="truncate text-sm text-muted-foreground">{s.subcategory}</p></div>
      </div>
    ),
  },
  { key: "category", header: "Category", sortable: true, value: (s) => s.category, render: (s) => <span className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold">{s.category}</span> },
  { key: "provider", header: "Provider", render: (s) => <span className="text-sm font-medium">{getBusiness(s.businessId)?.name ?? getProvider(s.providerId)?.name}</span> },
  { key: "price", header: "Price", sortable: true, value: (s) => s.price, align: "right", render: (s) => <span className="text-base font-bold">{money(s.price)}</span> },
  { key: "orders", header: "Orders", sortable: true, value: (s) => s.orders, align: "right", render: (s) => <span className="text-sm font-semibold">{s.orders}</span> },
  { key: "rating", header: "Rating", sortable: true, value: (s) => s.rating, align: "right", render: (s) => <span className="inline-flex items-center gap-1 text-sm font-semibold"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{s.rating.toFixed(1)}</span> },
  { key: "status", header: "Status", value: (s) => s.status, sortable: true, align: "right", render: (s) => <div className="flex justify-end"><StatusBadge status={s.status} /></div> },
];

const filters: FilterDef<Service>[] = [
  { key: "category", label: "Category", get: (s) => s.category, options: CATEGORIES.map((c) => ({ value: c.name, label: c.name })) },
  { key: "provider", label: "Provider", get: (s) => s.providerId, options: PROVIDERS.map((p) => ({ value: p.id, label: getBusiness(p.businessId)?.name ?? p.name })) },
];

type Tab = "ALL" | "PUBLISHED" | "PENDING_APPROVAL" | "SUSPENDED";

function ServicesDummy() {
  const [tab, setTab] = useState<Tab>("ALL");
  const n = (s: Service["status"]) => SERVICES.filter((x) => x.status === s).length;
  const rows = tab === "ALL" ? SERVICES : SERVICES.filter((s) => s.status === tab);
  const avgRating = SERVICES.reduce((a, s) => a + s.rating, 0) / Math.max(1, SERVICES.length);

  return (
    <AdminPage>
      <PageHeader title="Services" description="All services listed by providers across the marketplace."
        actions={<Button asChild className="h-11 gap-2 rounded-xl px-5 font-semibold"><Link href="/moderation"><ShieldAlert className="h-4 w-4" />Open moderation queue</Link></Button>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total services" value={SERVICES.length} icon={Store} hint={`${avgRating.toFixed(1)} avg. rating`} />
        <StatCard label="Published" value={n("PUBLISHED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Pending approval" value={n("PENDING_APPROVAL")} icon={Clock} tone="amber" hint="need review" />
        <StatCard label="Suspended" value={n("SUSPENDED")} icon={PauseCircle} tone="rose" />
      </div>

      <FilterPills<Tab> value={tab} onChange={setTab} items={[
        { value: "ALL", label: "All", count: SERVICES.length }, { value: "PUBLISHED", label: "Published", count: n("PUBLISHED") },
        { value: "PENDING_APPROVAL", label: "Pending approval", count: n("PENDING_APPROVAL") }, { value: "SUSPENDED", label: "Suspended", count: n("SUSPENDED") },
      ]} />

      <DataTable key={tab} rows={rows} columns={columns} filters={filters} rowHref={(s) => `/services/${s.id}`}
        searchPlaceholder="Search service, category, provider…" searchText={(s) => `${s.title} ${s.category} ${s.subcategory} ${getBusiness(s.businessId)?.name ?? ""}`} />
    </AdminPage>
  );
}

export default function ServicesTable() {
  return USE_BACKEND_SERVICES ? <ServicesLive /> : <ServicesDummy />;
}
