"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Banknote, Building2, CircleDollarSign, Percent, Scale, ShoppingBag, UserPlus, Users, Wrench, ClipboardCheck, Plus, BarChart3 } from "lucide-react";
import { AdminPage, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { AreaTrend, BarCompare, Donut } from "@/components/admin/charts";
import { Button } from "@/components/ui/button";
import { BUSINESSES, CATEGORIES, CUSTOMERS, ORDERS, PROVIDERS, REVENUE_TREND, SERVICES, USER_GROWTH, getCustomer, getService } from "@/data/adminData";

// Counts owned by other modules (disputes / payouts) — dummy numbers for the queue.
const OPEN_DISPUTES = 4;
const PAYOUT_REQUESTS = 6;

export default function Overview() {
  const { data: session } = useSession();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const adminName = (session?.user?.name || "Admin").split(" ")[0];
  const last = REVENUE_TREND[REVENUE_TREND.length - 1];
  const prev = REVENUE_TREND[REVENUE_TREND.length - 2];
  const pct = (a: number, b: number) => Math.round(((a - b) / b) * 1000) / 10;

  const activeCustomers = CUSTOMERS.filter((c) => c.status === "ACTIVE").length;
  const activeProviders = PROVIDERS.filter((p) => p.status === "ACTIVE").length;
  const pendingVerifications = BUSINESSES.filter((b) => b.status === "PENDING").length;
  const pendingServices = SERVICES.filter((s) => s.status === "PENDING_APPROVAL").length;
  const weekOrders = ORDERS.filter((o) => (new Date("2026-11-26").getTime() - new Date(o.createdAt).getTime()) / 86400000 <= 7).length;

  const byStatus = ["COMPLETED", "CONFIRMED", "IN_PROGRESS", "PENDING", "CANCELLED"].map((s) => ({
    name: s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()), value: ORDERS.filter((o) => o.status === s).length,
  }));

  const topProviders = [...PROVIDERS].sort((a, b) => b.earnings - a.earnings).slice(0, 5);
  const topCategories = CATEGORIES.map((c) => ({ name: c.name, orders: ORDERS.filter((o) => getService(o.serviceId)?.category === c.name).length }))
    .sort((a, b) => b.orders - a.orders).slice(0, 5);
  const maxCat = Math.max(1, ...topCategories.map((c) => c.orders));

  const queue = [
    { label: "Business verifications", count: pendingVerifications, href: "/verifications", icon: Building2 },
    { label: "Services awaiting approval", count: pendingServices, href: "/moderation", icon: ClipboardCheck },
    { label: "Open disputes", count: OPEN_DISPUTES, href: "/disputes", icon: Scale },
    { label: "Payout requests", count: PAYOUT_REQUESTS, href: "/payouts", icon: Banknote },
  ];

  return (
    <AdminPage>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary/70 p-6 text-primary-foreground shadow-md sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-black/10" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium text-primary-foreground/80">{greeting}, {adminName} 👋</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Here&apos;s what&apos;s happening on ServiceHub</h1>
            <p className="mt-2 max-w-xl text-sm text-primary-foreground/80 sm:text-base">You have <b>{pendingVerifications + pendingServices + OPEN_DISPUTES + PAYOUT_REQUESTS}</b> items waiting for review across verifications, services, disputes and payouts.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 rounded-xl bg-white px-6 text-primary hover:bg-white/90"><Link href="/verifications"><BadgeCheck className="h-4 w-4" />Review queue</Link></Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl border-2 border-white/70 bg-transparent px-6 text-white hover:bg-white hover:text-primary"><Link href="/reports"><BarChart3 className="h-4 w-4" />Reports</Link></Button>
          </div>
        </div>
      </div>

      <PageHeader
        title="Platform overview"
        description="Marketplace health across customers, providers, orders and revenue."
        actions={<Button asChild className="h-11 rounded-xl px-5"><Link href="/orders">View orders<ArrowRight className="h-4 w-4" /></Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Gross merchandise value" value={money(last.gmv)} delta={pct(last.gmv, prev.gmv)} hint="vs last month" icon={CircleDollarSign} />
        <StatCard label="Platform commission" value={money(last.commission)} delta={pct(last.commission, prev.commission)} hint="vs last month" icon={Percent} tone="emerald" />
        <StatCard label="Active customers" value={activeCustomers} delta={8.4} hint="this month" icon={Users} tone="violet" />
        <StatCard label="Active providers" value={activeProviders} delta={3.1} hint="this month" icon={Wrench} tone="amber" />
        <StatCard label="Orders (last 7 days)" value={weekOrders} delta={12.5} hint="vs previous week" icon={ShoppingBag} />
        <StatCard label="Pending approvals" value={pendingVerifications + pendingServices} hint="verifications + services" icon={BadgeCheck} tone="rose" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Revenue" description="GMV and platform commission, last 6 months" className="lg:col-span-2">
          <AreaTrend data={REVENUE_TREND} money series={[{ key: "gmv", label: "GMV" }, { key: "commission", label: "Commission", color: "#10b981" }]} />
        </Panel>
        <Panel title="Orders by status" description="All time">
          <Donut data={byStatus} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="User growth" description="New customers and providers" className="lg:col-span-2">
          <BarCompare data={USER_GROWTH} series={[{ key: "customers", label: "Customers" }, { key: "providers", label: "Providers", color: "#f59e0b" }]} height={240} />
        </Panel>
        <Panel title="Needs attention" description="Items waiting on an admin">
          <ul className="space-y-2">
            {queue.map((q) => (
              <li key={q.label}>
                <Link href={q.href} className="flex items-center gap-3 rounded-2xl border border-border/70 p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><q.icon className="h-5 w-5" /></span>
                  <span className="flex-1 text-sm font-semibold">{q.label}</span>
                  <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">{q.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent orders" action={<Button asChild variant="ghost" size="sm"><Link href="/orders">View all<ArrowRight className="h-4 w-4" /></Link></Button>} bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-6 py-4 font-semibold">Order</th><th className="px-4 py-4 font-semibold">Customer</th><th className="px-4 py-4 font-semibold">Service</th>
              <th className="px-4 py-4 font-semibold">Date</th><th className="px-4 py-4 text-right font-semibold">Amount</th><th className="px-6 py-4 text-right font-semibold">Status</th>
            </tr></thead>
            <tbody>
              {ORDERS.slice(0, 6).map((o) => (
                <tr key={o.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                  <td className="px-6 py-4 font-semibold"><Link href={`/orders/${o.id}`} className="text-primary hover:underline">{o.number}</Link></td>
                  <td className="px-4 py-4">{getCustomer(o.customerId)?.name}</td>
                  <td className="max-w-[260px] truncate px-4 py-4 text-muted-foreground">{getService(o.serviceId)?.title}</td>
                  <td className="px-4 py-4 text-muted-foreground">{shortDate(o.createdAt)}</td>
                  <td className="px-4 py-4 text-right font-semibold">{money(o.amount)}</td>
                  <td className="px-6 py-4"><div className="flex justify-end"><StatusBadge status={o.status} /></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Top providers" description="By lifetime earnings" className="lg:col-span-1">
          <ul className="space-y-3">
            {topProviders.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <Link href={`/providers/${p.id}`} className="min-w-0 hover:opacity-80"><PersonCell name={p.name} sub={`${p.rating} ★ · ${p.jobs} jobs`} avatar={p.avatar} /></Link>
                <span className="text-sm font-semibold">{money(p.earnings)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Top categories" description="By order volume" className="lg:col-span-1">
          <ul className="space-y-4">
            {topCategories.map((c) => (
              <li key={c.name}>
                <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{c.name}</span><span className="text-muted-foreground">{c.orders} orders</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(c.orders / maxCat) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Quick actions" className="lg:col-span-1">
          <div className="grid gap-2">
            {[
              { label: "Review verification requests", href: "/verifications", icon: BadgeCheck },
              { label: "Invite an admin user", href: "/staff", icon: UserPlus },
              { label: "Add a category", href: "/categories", icon: Plus },
              { label: "Approve payouts", href: "/payouts", icon: Banknote },
              { label: "Platform settings", href: "/settings", icon: Wrench },
            ].map((a) => (
              <Link key={a.label} href={a.href} className="flex items-center gap-3 rounded-2xl border border-border/70 px-3.5 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><a.icon className="h-5 w-5" /></span>{a.label}
                <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </AdminPage>
  );
}
