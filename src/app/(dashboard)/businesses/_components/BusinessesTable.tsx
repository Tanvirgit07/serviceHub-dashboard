"use client";

import Link from "next/link";
import { Building2, CheckCircle2, Clock, Ban, ShieldCheck, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, PageHeader, Panel, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { BUSINESSES, getProvider, type Business } from "@/data/adminData";
import { USE_BACKEND_BUSINESSES } from "@/lib/backend";
import BusinessesLive from "./BusinessesLive";

const uniq = (xs: string[]) => Array.from(new Set(xs)).sort().map((v) => ({ value: v, label: v }));

const columns: Column<Business>[] = [
  { key: "name", header: "Business", sortable: true, value: (b) => b.name, render: (b) => <PersonCell name={b.name} sub={b.email} avatar={b.logo} /> },
  { key: "owner", header: "Owner", render: (b) => <span className="text-xs font-medium">{getProvider(b.ownerId)?.name}</span> },
  { key: "category", header: "Category", sortable: true, value: (b) => b.category },
  { key: "city", header: "City", value: (b) => b.city },
  { key: "services", header: "Services", sortable: true, value: (b) => b.services, align: "right" },
  { key: "rating", header: "Rating", sortable: true, value: (b) => b.rating, align: "right", render: (b) => <span className="inline-flex items-center gap-1 text-xs font-semibold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{b.rating.toFixed(1)}</span> },
  { key: "status", header: "Status", sortable: true, value: (b) => b.status, render: (b) => <StatusBadge status={b.status} /> },
];

const filters: FilterDef<Business>[] = [
  { key: "status", label: "Status", get: (b) => b.status, options: ["VERIFIED", "PENDING", "REJECTED", "SUSPENDED"].map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() })) },
  { key: "category", label: "Category", get: (b) => b.category, options: uniq(BUSINESSES.map((b) => b.category)) },
  { key: "city", label: "City", get: (b) => b.city, options: uniq(BUSINESSES.map((b) => b.city)) },
];

function BusinessesDummy() {
  const count = (s: Business["status"]) => BUSINESSES.filter((b) => b.status === s).length;
  const pending = BUSINESSES.filter((b) => b.status === "PENDING").slice(0, 4);
  const cats = Array.from(new Set(BUSINESSES.map((b) => b.category))).map((c) => ({ c, n: BUSINESSES.filter((b) => b.category === c).length })).sort((a, b) => b.n - a.n).slice(0, 5);
  const maxCat = Math.max(1, ...cats.map((x) => x.n));
  return (
    <AdminPage>
      <PageHeader
        title="Businesses"
        description="Every business registered on the marketplace, with verification status."
        actions={<Button asChild className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold"><Link href="/verifications"><ShieldCheck className="h-4 w-4" />Verification requests</Link></Button>}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total businesses" value={BUSINESSES.length} icon={Building2} />
        <StatCard label="Verified" value={count("VERIFIED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Awaiting review" value={count("PENDING")} icon={Clock} tone="amber" />
        <StatCard label="Suspended / rejected" value={count("SUSPENDED") + count("REJECTED")} icon={Ban} tone="rose" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3" title="Needs your attention" description="Businesses waiting for verification" action={<Button asChild variant="outline" className="h-9 rounded-xl text-xs"><Link href="/verifications">Open queue</Link></Button>}>
          {pending.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">All caught up — nothing is waiting.</p> : (
            <ul className="space-y-1">
              {pending.map((b) => (
                <li key={b.id}>
                  <Link href={`/businesses/${b.id}`} className="flex items-center gap-4 rounded-2xl p-2.5 transition-colors hover:bg-muted/50">
                    <div className="min-w-0 flex-1"><PersonCell name={b.name} sub={`${b.category} · ${b.city}`} avatar={b.logo} /></div>
                    <span className="hidden text-xs text-muted-foreground sm:block">Registered {shortDate(b.createdAt)}</span>
                    <StatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="lg:col-span-2" title="By category" description="Where businesses operate">
          <ul className="space-y-4">
            {cats.map((x) => (
              <li key={x.c}>
                <div className="mb-1.5 flex items-center justify-between text-sm"><span className="font-medium">{x.c}</span><span className="font-bold">{x.n}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.n / maxCat) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <DataTable rows={BUSINESSES} columns={columns} filters={filters} rowHref={(b) => `/businesses/${b.id}`}
        searchPlaceholder="Search by business, owner, email…"
        searchText={(b) => `${b.name} ${b.email} ${b.category} ${getProvider(b.ownerId)?.name ?? ""}`} />
    </AdminPage>
  );
}

export default function BusinessesTable() {
  return USE_BACKEND_BUSINESSES ? <BusinessesLive /> : <BusinessesDummy />;
}
