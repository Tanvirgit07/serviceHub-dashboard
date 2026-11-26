"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Ban, BadgeCheck, Building2, CheckCircle2, Mail, MessageSquare, Phone, Star, Wrench, Wallet, ShoppingBag } from "lucide-react";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { BarCompare, LineTrend } from "@/components/admin/charts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MONTHS, SERVICES, getBusiness, getCustomer, getProvider, getService, ordersOfProvider, type Order, type Service } from "@/data/adminData";
import { usePatches } from "@/data/adminUsersStore";
import { PROVIDER_PATCH_KEY, applyProviderPatch, type ProviderPatch } from "./shared";

function hash(s: string) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; }

export default function ProviderDetail({ id }: { id: string }) {
  const base = getProvider(id);
  const { patches, patch } = usePatches<ProviderPatch>(PROVIDER_PATCH_KEY);
  const [dialog, setDialog] = useState<null | "suspend" | "activate" | "verify">(null);

  const perf = useMemo(() => {
    const h = hash(id);
    return MONTHS.map((label, i) => ({ label, orders: 8 + ((h >> (i % 5)) % 14) + i * 2, revenue: 400 + ((h * (i + 3)) % 900) + i * 120 }));
  }, [id]);
  const dist = useMemo(() => { const h = hash(id); const a = [60 + (h % 20), 22, 9, 4, 2 + (h % 3)]; return a.map((v, i) => ({ star: 5 - i, v })); }, [id]);

  if (!base) return <AdminPage><EmptyState icon={Wrench} title="Provider not found" /><Button asChild variant="outline"><Link href="/providers">Back to providers</Link></Button></AdminPage>;

  const p = applyProviderPatch(base, patches[id]);
  const biz = getBusiness(p.businessId);
  const services = SERVICES.filter((s) => s.providerId === id);
  const orders = ordersOfProvider(id);
  const distTotal = dist.reduce((s, d) => s + d.v, 0);

  const sCols: Column<Service>[] = [
    { key: "t", header: "Service", render: (r) => <span className="font-medium">{r.title}</span> },
    { key: "c", header: "Category", render: (r) => <span className="text-muted-foreground">{r.category}</span>, className: "hidden md:table-cell" },
    { key: "p", header: "Price", align: "right", value: (r) => r.price, sortable: true, render: (r) => money(r.price) },
    { key: "o", header: "Orders", align: "right", value: (r) => r.orders, sortable: true },
    { key: "s", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];
  const oCols: Column<Order>[] = [
    { key: "n", header: "Order", render: (r) => <span className="whitespace-nowrap font-semibold text-primary">{r.number}</span> },
    { key: "c", header: "Customer", render: (r) => getCustomer(r.customerId)?.name },
    { key: "d", header: "Date", value: (r) => r.createdAt, sortable: true, render: (r) => shortDate(r.createdAt) },
    { key: "a", header: "Amount", align: "right", render: (r) => money(r.amount) },
    { key: "st", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  const cyclePlan = () => { const next = p.plan === "FREE" ? "PRO" : p.plan === "PRO" ? "BUSINESS" : "FREE"; patch(id, { plan: next }); toast.success(`Plan changed to ${next}`); };

  return (
    <AdminPage>
      <PageHeader back={{ href: "/providers", label: "All providers" }} title={p.name} description={`${biz?.name ?? "Provider"} · joined ${shortDate(p.joinedAt)}`}
        actions={<>
          <Button variant="outline" size="sm" onClick={() => toast.success(`Message sent to ${p.name}`)}><MessageSquare className="h-4 w-4" />Message</Button>
          <Button variant="outline" size="sm" onClick={cyclePlan}>Change plan ({p.plan})</Button>
          {!p.verified && <Button variant="outline" size="sm" onClick={() => setDialog("verify")}><BadgeCheck className="h-4 w-4" />Verify</Button>}
          {p.status === "SUSPENDED" ? <Button size="sm" onClick={() => setDialog("activate")}><CheckCircle2 className="h-4 w-4" />Activate</Button>
            : <Button variant="destructive" size="sm" onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
        </>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel>
          <div className="flex items-start justify-between"><PersonCell name={p.name} sub={p.id} avatar={p.avatar} /><StatusBadge status={p.status} /></div>
          <div className="mt-4 flex flex-wrap gap-2"><Badge variant={p.plan === "FREE" ? "muted" : p.plan === "PRO" ? "info" : "purple"}>{p.plan} plan</Badge>{p.verified ? <Badge variant="success"><BadgeCheck className="h-3 w-3" />Verified</Badge> : <Badge variant="warning">Unverified</Badge>}</div>
          <div className="mt-5 space-y-3 text-sm text-muted-foreground"><p className="flex items-center gap-2"><Mail className="h-4 w-4" />{p.email}</p><p className="flex items-center gap-2"><Phone className="h-4 w-4" />{p.phone}</p></div>
          {biz && (
            <Link href={`/businesses/${biz.id}`} className="mt-5 flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-accent">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Building2 className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{biz.name}</span><span className="text-xs text-muted-foreground">{biz.category} · {biz.employees} staff</span></span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          )}
        </Panel>
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Lifetime earnings" value={money(p.earnings)} icon={Wallet} tone="emerald" />
            <StatCard label="Jobs completed" value={p.jobs} icon={ShoppingBag} />
            <StatCard label="Rating" value={p.rating} hint={`${services.length} services`} icon={Star} tone="amber" />
          </div>
          <Panel title="Details"><DetailList items={[{ label: "City", value: p.city }, { label: "Joined", value: shortDate(p.joinedAt) }, { label: "Business status", value: biz ? <StatusBadge status={biz.status} /> : "—" }, { label: "Commission tier", value: p.plan === "BUSINESS" ? "8%" : p.plan === "PRO" ? "10%" : "12%" }]} /></Panel>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly orders"><BarCompare data={perf} series={[{ key: "orders", label: "Orders" }]} height={230} /></Panel>
        <Panel title="Monthly revenue"><LineTrend data={perf} series={[{ key: "revenue", label: "Revenue", color: "#10b981" }]} height={230} /></Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3"><h3 className="text-sm font-semibold">Services ({services.length})</h3><DataTable rows={services} columns={sCols} pageSize={5} rowHref={(r) => `/services/${r.id}`} searchPlaceholder="Search services…" searchText={(r) => r.title} empty="No services listed" /></div>
        <Panel title="Reviews summary" description={`${p.rating} average rating`}>
          <ul className="space-y-2.5">{dist.map((d) => (
            <li key={d.star} className="flex items-center gap-3 text-xs"><span className="flex w-8 items-center gap-0.5 font-semibold">{d.star}<Star className="h-3 w-3 fill-amber-400 text-amber-400" /></span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(d.v / distTotal) * 100}%` }} /></div><span className="w-8 text-right text-muted-foreground">{d.v}</span></li>))}</ul>
        </Panel>
      </div>

      <div className="space-y-3"><h3 className="text-sm font-semibold">Recent orders</h3><DataTable rows={orders} columns={oCols} pageSize={5} rowHref={(r) => `/orders/${r.id}`} searchPlaceholder="Search orders…" searchText={(r) => `${r.number} ${getCustomer(r.customerId)?.name ?? ""} ${getService(r.serviceId)?.title ?? ""}`} empty="No orders yet" /></div>

      <ConfirmDialog open={dialog === "suspend"} onOpenChange={(o) => !o && setDialog(null)} destructive withReason title="Suspend this provider?" description="Their services will be hidden and they cannot accept new orders." confirmLabel="Suspend" onConfirm={() => { patch(id, { status: "SUSPENDED" }); toast.success("Provider suspended"); }} />
      <ConfirmDialog open={dialog === "activate"} onOpenChange={(o) => !o && setDialog(null)} title="Reactivate this provider?" confirmLabel="Activate" onConfirm={() => { patch(id, { status: "ACTIVE" }); toast.success("Provider activated"); }} />
      <ConfirmDialog open={dialog === "verify"} onOpenChange={(o) => !o && setDialog(null)} title="Mark provider as verified?" description="A verified badge will appear on their public profile." confirmLabel="Verify" onConfirm={() => { patch(id, { verified: true, status: "ACTIVE" }); toast.success("Provider verified"); }} />
    </AdminPage>
  );
}
