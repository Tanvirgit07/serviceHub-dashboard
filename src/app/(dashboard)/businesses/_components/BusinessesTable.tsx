"use client";

import Link from "next/link";
import { Building2, CheckCircle2, Clock, Ban, ShieldCheck, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, PageHeader, PersonCell, StatCard, StatusBadge } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { BUSINESSES, getProvider, type Business } from "@/data/adminData";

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

export default function BusinessesTable() {
  const count = (s: Business["status"]) => BUSINESSES.filter((b) => b.status === s).length;
  return (
    <AdminPage>
      <PageHeader
        title="Businesses"
        description="Every business registered on the marketplace, with verification status."
        actions={<Button asChild><Link href="/verifications"><ShieldCheck className="h-4 w-4" />Verification requests</Link></Button>}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total businesses" value={BUSINESSES.length} icon={Building2} />
        <StatCard label="Verified" value={count("VERIFIED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Awaiting review" value={count("PENDING")} icon={Clock} tone="amber" />
        <StatCard label="Suspended / rejected" value={count("SUSPENDED") + count("REJECTED")} icon={Ban} tone="rose" />
      </div>
      <DataTable rows={BUSINESSES} columns={columns} filters={filters} rowHref={(b) => `/businesses/${b.id}`}
        searchPlaceholder="Search by business, owner, email…"
        searchText={(b) => `${b.name} ${b.email} ${b.category} ${getProvider(b.ownerId)?.name ?? ""}`} />
    </AdminPage>
  );
}
