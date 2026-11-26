"use client";

import { useMemo } from "react";
import { BadgeCheck, Star, Users, Wallet, Wrench } from "lucide-react";
import Link from "next/link";
import { AdminPage, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { Badge } from "@/components/ui/badge";
import { PROVIDERS, getBusiness, type Provider } from "@/data/adminData";
import { usePatches } from "@/data/adminUsersStore";
import { PROVIDER_PATCH_KEY, applyProviderPatch, type ProviderPatch } from "./shared";
import { USE_BACKEND_USERS } from "@/lib/backend";
import ProvidersTableLive from "./ProvidersTableLive";

function ProvidersTableDummy() {
  const { patches } = usePatches<ProviderPatch>(PROVIDER_PATCH_KEY);
  const rows = useMemo(() => PROVIDERS.map((p) => applyProviderPatch(p, patches[p.id])), [patches]);

  const top = [...rows].sort((a, b) => b.earnings - a.earnings).slice(0, 5);
  const plans = (["FREE", "PRO", "BUSINESS"] as const).map((plan) => ({ plan, n: rows.filter((r) => r.plan === plan).length }));

  const columns: Column<Provider>[] = [
    { key: "name", header: "Provider", sortable: true, value: (r) => r.name, render: (r) => <PersonCell name={r.name} sub={getBusiness(r.businessId)?.name} avatar={r.avatar} /> },
    { key: "rating", header: "Rating", sortable: true, value: (r) => r.rating, render: (r) => <span className="inline-flex items-center gap-1 font-semibold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{r.rating}</span> },
    { key: "jobs", header: "Jobs", sortable: true, value: (r) => r.jobs, align: "right" },
    { key: "earnings", header: "Earnings", sortable: true, value: (r) => r.earnings, align: "right", render: (r) => <span className="font-semibold">{money(r.earnings)}</span> },
    { key: "plan", header: "Plan", render: (r) => <Badge variant={r.plan === "FREE" ? "muted" : r.plan === "PRO" ? "info" : "purple"}>{r.plan}</Badge>, className: "hidden md:table-cell" },
    { key: "verified", header: "Verified", render: (r) => r.verified ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"><BadgeCheck className="h-4 w-4" />Verified</span> : <span className="text-xs text-muted-foreground">Not verified</span>, className: "hidden lg:table-cell" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];
  const filters: FilterDef<Provider>[] = [
    { key: "plan", label: "Plan", get: (r) => r.plan, options: ["FREE", "PRO", "BUSINESS"].map((v) => ({ value: v, label: v })) },
    { key: "status", label: "Status", get: (r) => r.status, options: [{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }, { value: "SUSPENDED", label: "Suspended" }] },
    { key: "verified", label: "Verified", get: (r) => String(r.verified), options: [{ value: "true", label: "Verified" }, { value: "false", label: "Unverified" }] },
  ];

  return (
    <AdminPage>
      <PageHeader title="Providers" description="Service professionals and business owners on the marketplace." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total providers" value={rows.length} icon={Users} />
        <StatCard label="Verified" value={rows.filter((r) => r.verified).length} icon={BadgeCheck} tone="emerald" />
        <StatCard label="Avg. rating" value={(rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1)} icon={Star} tone="amber" />
        <StatCard label="Provider earnings" value={money(rows.reduce((s, r) => s + r.earnings, 0))} icon={Wallet} tone="violet" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3" title="Top performers" description="Providers with the highest lifetime earnings">
          <ul className="space-y-1">
            {top.map((p, i) => (
              <li key={p.id}>
                <Link href={`/providers/${p.id}`} className="flex items-center gap-4 rounded-2xl p-2.5 transition-colors hover:bg-muted/50">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${i === 0 ? "bg-amber-400/20 text-amber-600" : "bg-muted text-muted-foreground"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1"><PersonCell name={p.name} sub={getBusiness(p.businessId)?.name} avatar={p.avatar} /></div>
                  <span className="hidden items-center gap-1 text-sm font-semibold sm:inline-flex"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{p.rating}</span>
                  <span className="text-base font-extrabold tracking-tight">{money(p.earnings)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-2" title="Plans" description="How providers are subscribed">
          <ul className="space-y-4">
            {plans.map((x) => (
              <li key={x.plan}>
                <div className="mb-1.5 flex items-center justify-between text-sm"><span className="font-medium">{x.plan === "FREE" ? "Free" : x.plan === "PRO" ? "Pro" : "Business"}</span><span className="font-bold">{x.n} <span className="font-normal text-muted-foreground">({Math.round((x.n / rows.length) * 100)}%)</span></span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.n / rows.length) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <DataTable rows={rows} columns={columns} filters={filters} rowHref={(r) => `/providers/${r.id}`} searchPlaceholder="Search provider or business…" searchText={(r) => `${r.name} ${r.email} ${getBusiness(r.businessId)?.name ?? ""}`}
        toolbar={<span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex"><Wrench className="h-3.5 w-3.5" />Click a row for details</span>} />
    </AdminPage>
  );
}

/** NEXT_PUBLIC_ADMIN_BACKEND_USERS=true → real API, otherwise the dummy data above. */
export default function ProvidersTable() {
  return USE_BACKEND_USERS ? <ProvidersTableLive /> : <ProvidersTableDummy />;
}
