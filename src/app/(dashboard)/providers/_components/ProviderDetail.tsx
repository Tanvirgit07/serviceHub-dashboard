"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Ban, BadgeCheck, Building2, CheckCircle2, ChevronLeft, Mail, MessageSquare, Phone, Star, Wrench, Wallet, ShoppingBag } from "lucide-react";
import { AdminPage, DetailList, EmptyState, Panel, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { BarCompare, LineTrend } from "@/components/admin/charts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MONTHS, SERVICES, getBusiness, getCustomer, getProvider, getService, ordersOfProvider, type Order, type Service } from "@/data/adminData";
import { usePatches } from "@/data/adminUsersStore";
import { PROVIDER_PATCH_KEY, applyProviderPatch, type ProviderPatch } from "./shared";
import { USE_BACKEND_USERS } from "@/lib/backend";
import ProviderDetailLive from "./ProviderDetailLive";

function hash(s: string) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; }

function ProviderDetailDummy({ id }: { id: string }) {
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
      <Link href="/providers" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />All providers</Link>

      {/* Hero */}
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
                <p className="mt-1 text-sm text-muted-foreground">{biz?.name ?? "Provider"} · {p.city} · joined {shortDate(p.joinedAt)}</p>
                <div className="mt-2.5 flex flex-wrap gap-2"><Badge variant={p.plan === "FREE" ? "muted" : p.plan === "PRO" ? "info" : "purple"}>{p.plan} plan</Badge>{p.verified ? <Badge variant="success"><BadgeCheck className="h-3 w-3" />Verified</Badge> : <Badge variant="warning">Unverified</Badge>}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={() => toast.success(`Message sent to ${p.name}`)}><MessageSquare className="h-4 w-4" />Message</Button>
              <Button variant="outline" className="h-11 rounded-xl" onClick={cyclePlan}>Change plan ({p.plan})</Button>
              {!p.verified && <Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={() => setDialog("verify")}><BadgeCheck className="h-4 w-4" />Verify</Button>}
              {p.status === "SUSPENDED" ? <Button className="h-11 gap-2 rounded-xl" onClick={() => setDialog("activate")}><CheckCircle2 className="h-4 w-4" />Activate</Button>
                : <Button variant="destructive" className="h-11 gap-2 rounded-xl" onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[{ icon: Mail, v: p.email }, { icon: Phone, v: p.phone }].map((c) => (
              <div key={c.v} className="flex items-center gap-3 rounded-2xl bg-muted/40 px-4 py-3 text-sm"><c.icon className="h-4 w-4 shrink-0 text-primary" /><span className="truncate">{c.v}</span></div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Lifetime earnings" value={money(p.earnings)} icon={Wallet} tone="emerald" />
        <StatCard label="Jobs completed" value={p.jobs} icon={ShoppingBag} />
        <StatCard label="Rating" value={p.rating} hint={`${services.length} services`} icon={Star} tone="amber" />
        <StatCard label="Commission tier" value={p.plan === "BUSINESS" ? "8%" : p.plan === "PRO" ? "10%" : "12%"} icon={Wrench} tone="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {biz && (
          <Panel title="Business" description="Registered business of this provider">
            <Link href={`/businesses/${biz.id}`} className="flex items-center gap-4 rounded-2xl border border-border/70 p-4 transition-colors hover:bg-muted/40">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-base font-bold">{biz.name}</span><span className="text-sm text-muted-foreground">{biz.category} · {biz.employees} staff</span></span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </Panel>
        )}
        <Panel className={biz ? "lg:col-span-2" : "lg:col-span-3"} title="Details"><DetailList items={[{ label: "City", value: p.city }, { label: "Joined", value: shortDate(p.joinedAt) }, { label: "Business status", value: biz ? <StatusBadge status={biz.status} /> : "—" }, { label: "Provider ID", value: p.id }]} /></Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly orders"><BarCompare data={perf} series={[{ key: "orders", label: "Orders" }]} height={230} /></Panel>
        <Panel title="Monthly revenue"><LineTrend data={perf} series={[{ key: "revenue", label: "Revenue", color: "#10b981" }]} height={230} /></Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3"><h3 className="text-lg font-bold tracking-tight">Services ({services.length})</h3><DataTable rows={services} columns={sCols} pageSize={5} rowHref={(r) => `/services/${r.id}`} searchPlaceholder="Search services…" searchText={(r) => r.title} empty="No services listed" /></div>
        <Panel title="Reviews summary" description={`${p.rating} average rating`}>
          <ul className="space-y-2.5">{dist.map((d) => (
            <li key={d.star} className="flex items-center gap-3 text-sm"><span className="flex w-8 items-center gap-0.5 font-semibold">{d.star}<Star className="h-3 w-3 fill-amber-400 text-amber-400" /></span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(d.v / distTotal) * 100}%` }} /></div><span className="w-8 text-right text-muted-foreground">{d.v}</span></li>))}</ul>
        </Panel>
      </div>

      <div className="space-y-3"><h3 className="text-lg font-bold tracking-tight">Recent orders</h3><DataTable rows={orders} columns={oCols} pageSize={5} rowHref={(r) => `/orders/${r.id}`} searchPlaceholder="Search orders…" searchText={(r) => `${r.number} ${getCustomer(r.customerId)?.name ?? ""} ${getService(r.serviceId)?.title ?? ""}`} empty="No orders yet" /></div>

      <ConfirmDialog open={dialog === "suspend"} onOpenChange={(o) => !o && setDialog(null)} destructive withReason title="Suspend this provider?" description="Their services will be hidden and they cannot accept new orders." confirmLabel="Suspend" onConfirm={() => { patch(id, { status: "SUSPENDED" }); toast.success("Provider suspended"); }} />
      <ConfirmDialog open={dialog === "activate"} onOpenChange={(o) => !o && setDialog(null)} title="Reactivate this provider?" confirmLabel="Activate" onConfirm={() => { patch(id, { status: "ACTIVE" }); toast.success("Provider activated"); }} />
      <ConfirmDialog open={dialog === "verify"} onOpenChange={(o) => !o && setDialog(null)} title="Mark provider as verified?" description="A verified badge will appear on their public profile." confirmLabel="Verify" onConfirm={() => { patch(id, { verified: true, status: "ACTIVE" }); toast.success("Provider verified"); }} />
    </AdminPage>
  );
}

/** NEXT_PUBLIC_ADMIN_BACKEND_USERS=true → real API, otherwise the dummy data above. */
export default function ProviderDetail({ id }: { id: string }) {
  return USE_BACKEND_USERS ? <ProviderDetailLive id={id} /> : <ProviderDetailDummy id={id} />;
}
