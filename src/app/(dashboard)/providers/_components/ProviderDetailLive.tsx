"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, Building2, CheckCircle2, ChevronLeft, Loader2, Mail, MapPin, Phone, ShoppingBag, Wrench } from "lucide-react";
import { AdminPage, DetailList, EmptyState, Panel, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ApiProviderDetail } from "@/features/providers/api";
import { toLiveProvider } from "@/features/providers/adapter";
import { useProviderDetail, useSetProviderStatus } from "@/features/providers/hooks";

type LiveService = ApiProviderDetail["services"][number] & { id: string };

/** Provider detail backed by the real API. Plan, verification, rating, earnings and charts arrive in later phases, so they are not shown. */
export default function ProviderDetailLive({ id }: { id: string }) {
  const q = useProviderDetail(id);
  const statusMutation = useSetProviderStatus();
  const [dialog, setDialog] = useState<null | "suspend" | "activate">(null);

  if (q.isLoading) return <AdminPage><div className="flex items-center justify-center gap-3 py-32 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" />Loading provider…</div></AdminPage>;
  if (q.isError || !q.data) {
    return <AdminPage><EmptyState icon={Wrench} title="Provider not found" description={q.error instanceof Error ? q.error.message : undefined} /><Button asChild variant="outline"><Link href="/providers">Back to providers</Link></Button></AdminPage>;
  }

  const d = q.data;
  const p = toLiveProvider(d);
  const biz = d.businessProfile;

  const sCols: Column<LiveService>[] = [
    { key: "t", header: "Service", render: (r) => <span className="font-medium">{r.title}</span> },
    { key: "p", header: "Price", align: "right", value: (r) => Number(r.price), sortable: true, render: (r) => money(Number(r.price)) },
    { key: "o", header: "Orders", align: "right", value: (r) => r.ordersCount, sortable: true },
    { key: "s", header: "Availability", render: (r) => <StatusBadge status={r.availability ? "ACTIVE" : "INACTIVE"} label={r.availability ? "Available" : "Paused"} /> },
  ];

  return (
    <AdminPage>
      <Link href="/providers" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />All providers</Link>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        <div className="h-28 bg-gradient-to-r from-primary/90 via-primary/70 to-sky-400/60 sm:h-32" />
        <div className="px-6 pb-6 sm:px-8">
          <div className="-mt-12 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <Avatar className="h-24 w-24 border-4 border-card shadow-md">
                <AvatarImage src={p.avatar} alt={p.name} />
                <AvatarFallback className="bg-primary/10 text-2xl font-bold text-primary">{p.name.split(" ").map((x) => x[0]).join("").slice(0, 2)}</AvatarFallback>
              </Avatar>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{p.name}</h1><StatusBadge status={p.status} /></div>
                <p className="mt-1 text-sm text-muted-foreground">{p.businessName} · joined {shortDate(p.joinedAt)}</p>
                <div className="mt-2.5 flex flex-wrap gap-2"><Badge variant="muted">Provider</Badge></div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.status === "SUSPENDED" || p.status === "INACTIVE"
                ? <Button className="h-11 gap-2 rounded-xl" disabled={statusMutation.isPending} onClick={() => setDialog("activate")}><CheckCircle2 className="h-4 w-4" />Activate</Button>
                : <Button variant="destructive" className="h-11 gap-2 rounded-xl" disabled={statusMutation.isPending} onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[{ icon: Mail, v: p.email }, { icon: Phone, v: p.phone }, { icon: MapPin, v: p.businessAddress }].map((c) => (
              <div key={c.v} className="flex items-center gap-3 rounded-2xl bg-muted/40 px-4 py-3 text-sm"><c.icon className="h-4 w-4 shrink-0 text-primary" /><span className="truncate">{c.v}</span></div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Orders received" value={p.jobs} icon={ShoppingBag} tone="violet" />
        <StatCard label="Services listed" value={d.services.length} icon={Wrench} />
        <StatCard label="Account status" value={p.status.charAt(0) + p.status.slice(1).toLowerCase()} icon={CheckCircle2} tone={p.status === "ACTIVE" ? "emerald" : "rose"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Business" description="Registered business of this provider">
          {biz ? (
            <div className="flex items-start gap-4 rounded-2xl border border-border/70 p-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 className="h-6 w-6" /></span>
              <span className="min-w-0"><span className="block truncate text-base font-bold">{biz.businessName}</span><span className="block text-sm text-muted-foreground">{biz.phone}</span><span className="block text-sm text-muted-foreground">{biz.address}</span></span>
            </div>
          ) : <p className="text-sm text-muted-foreground">This provider has not set up a business profile yet.</p>}
        </Panel>
        <Panel className="lg:col-span-2" title="Details">
          <DetailList items={[{ label: "Joined", value: shortDate(p.joinedAt) }, { label: "Last active", value: shortDate(p.lastActive) }, { label: "Business phone", value: biz?.phone ?? "—" }, { label: "Provider ID", value: p.id }]} />
        </Panel>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-bold tracking-tight">Services ({d.services.length})</h3>
        <DataTable rows={d.services} columns={sCols} pageSize={5} searchPlaceholder="Search services…" searchText={(r) => r.title} empty="No services listed" />
      </div>

      <ConfirmDialog open={dialog === "suspend"} onOpenChange={(o) => !o && setDialog(null)} destructive withReason title="Suspend this provider?" description="They are signed out, their account is blocked and they cannot accept new orders." confirmLabel="Suspend"
        onConfirm={(reason) => statusMutation.mutate({ id, status: "SUSPENDED", reason })} />
      <ConfirmDialog open={dialog === "activate"} onOpenChange={(o) => !o && setDialog(null)} title="Reactivate this provider?" confirmLabel="Activate"
        onConfirm={() => statusMutation.mutate({ id, status: "ACTIVE" })} />
    </AdminPage>
  );
}
