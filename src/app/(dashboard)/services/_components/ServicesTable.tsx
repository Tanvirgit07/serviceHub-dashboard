"use client";

import Link from "next/link";
import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { AdminPage, PageHeader, StatusBadge, money } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { CATEGORIES, PROVIDERS, SERVICES, getBusiness, getProvider, type Service } from "@/data/adminData";

const columns: Column<Service>[] = [
  {
    key: "title", header: "Service", sortable: true, value: (s) => s.title,
    render: (s) => (
      <div className="flex min-w-0 items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.image} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{s.title}</p><p className="truncate text-xs text-muted-foreground">{s.subcategory}</p></div>
      </div>
    ),
  },
  { key: "category", header: "Category", sortable: true, value: (s) => s.category },
  { key: "provider", header: "Provider", render: (s) => <span className="text-xs font-medium">{getBusiness(s.businessId)?.name ?? getProvider(s.providerId)?.name}</span> },
  { key: "price", header: "Price", sortable: true, value: (s) => s.price, align: "right", render: (s) => <span className="font-semibold">{money(s.price)}</span> },
  { key: "orders", header: "Orders", sortable: true, value: (s) => s.orders, align: "right" },
  { key: "rating", header: "Rating", sortable: true, value: (s) => s.rating, align: "right", render: (s) => <span className="inline-flex items-center gap-1 text-xs font-semibold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{s.rating.toFixed(1)}</span> },
  { key: "status", header: "Status", value: (s) => s.status, sortable: true, render: (s) => <StatusBadge status={s.status} /> },
];

const filters: FilterDef<Service>[] = [
  { key: "category", label: "Category", get: (s) => s.category, options: CATEGORIES.map((c) => ({ value: c.name, label: c.name })) },
  { key: "provider", label: "Provider", get: (s) => s.providerId, options: PROVIDERS.map((p) => ({ value: p.id, label: getBusiness(p.businessId)?.name ?? p.name })) },
];

type Tab = "ALL" | "PUBLISHED" | "PENDING_APPROVAL" | "SUSPENDED";

export default function ServicesTable() {
  const [tab, setTab] = useState<Tab>("ALL");
  const n = (s: Service["status"]) => SERVICES.filter((x) => x.status === s).length;
  const rows = tab === "ALL" ? SERVICES : SERVICES.filter((s) => s.status === tab);

  return (
    <AdminPage>
      <PageHeader title="Services" description="All services listed by providers across the marketplace."
        actions={<Button asChild variant="outline"><Link href="/moderation">Open moderation queue</Link></Button>} />
      <Tabs value={tab} onChange={(v) => setTab(v as Tab)} items={[
        { value: "ALL", label: "All", count: SERVICES.length }, { value: "PUBLISHED", label: "Published", count: n("PUBLISHED") },
        { value: "PENDING_APPROVAL", label: "Pending approval", count: n("PENDING_APPROVAL") }, { value: "SUSPENDED", label: "Suspended", count: n("SUSPENDED") },
      ]} />
      <DataTable key={tab} rows={rows} columns={columns} filters={filters} rowHref={(s) => `/services/${s.id}`}
        searchPlaceholder="Search service, category, provider…" searchText={(s) => `${s.title} ${s.category} ${s.subcategory} ${getBusiness(s.businessId)?.name ?? ""}`} />
    </AdminPage>
  );
}
