"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowRight, BadgeCheck, Banknote, BarChart3, CheckCircle2, CircleDollarSign, Loader2, Percent, Plus, ShoppingBag, Star, UserPlus, Users, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, EmptyState, PageHeader, Panel, StatCard } from "@/components/admin/ui";
import { AreaTrend, BarCompare } from "@/components/admin/charts";
import { cn } from "@/lib/utils";
import { RANGE_ITEMS, type Range } from "@/features/analytics/api";
import { useOverview } from "@/features/analytics/hooks";
import { Pills } from "./kit-a";
import { formatMoney, type CurrencyCode } from "@/lib/currency";

const fmt = (n: number, cur = "USD") => formatMoney(n, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2, fromCurrency: cur as CurrencyCode });

/** Platform overview computed by the API from the real orders, accounts and queues (NEXT_PUBLIC_ADMIN_BACKEND_ANALYTICS=true). */
export default function OverviewLive() {
  const { data: session } = useSession();
  const [range, setRange] = useState<Range>("30d");
  const q = useOverview(range);
  const d = q.data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const adminName = (session?.user?.name || "Admin").split(" ")[0];
  const waiting = d?.needsAttention.reduce((t, a) => t + a.count, 0) ?? 0;
  const first = d?.needsAttention.find((a) => a.count > 0);

  return (
    <AdminPage>
      <div className="rounded-md border border-primary/25 bg-primary/10 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">{greeting}, {adminName}</p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">Here&apos;s what&apos;s happening on ServiceHub</h1>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">{d ? (waiting ? <>You have <b className="text-foreground">{waiting}</b> item{waiting === 1 ? "" : "s"} waiting across the platform.</> : "Everything is handled — nothing is waiting for review.") : "Loading the latest numbers…"}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {first && <Button asChild className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold"><Link href={first.href}><BadgeCheck className="h-4 w-4" />{first.label}</Link></Button>}
            <Button asChild variant="outline" className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold"><Link href="/reports"><BarChart3 className="h-4 w-4" />Open reports</Link></Button>
          </div>
        </div>
      </div>

      <PageHeader title="Platform overview" description={d ? `${d.label} · ${d.timezone}` : "Marketplace health across customers, providers, orders and revenue."} actions={<Pills value={range} onChange={(v) => setRange(v as Range)} items={RANGE_ITEMS} />} />

      {q.isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />)}
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-2" />
            <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card" />
          </div>
        </div>
      ) : q.isError || !d ? <EmptyState icon={BarChart3} title="Couldn't load the overview" description={(q.error as Error | null)?.message ?? "Please try again."} /> : (
        <div className={cn("space-y-6 transition-opacity", q.isFetching && "opacity-60")}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {d.kpis.gmv !== null && <StatCard label="Gross bookings (GMV)" value={fmt(d.kpis.gmv, d.currency)} delta={d.kpis.gmvDelta ?? undefined} hint="vs previous period" icon={CircleDollarSign} />}
            {d.kpis.revenue !== null && <StatCard label="Platform revenue" value={fmt(d.kpis.revenue, d.currency)} delta={d.kpis.revenueDelta ?? undefined} hint="commission + fees" icon={Percent} tone="emerald" />}
            <StatCard label="Orders" value={d.kpis.orders} delta={d.kpis.ordersDelta} hint={`${d.kpis.completionRate}% completed`} icon={ShoppingBag} tone="violet" />
            <StatCard label="New customers" value={d.kpis.newCustomers} delta={d.kpis.newCustomersDelta} hint={`${d.totals.customers.toLocaleString()} in total`} icon={Users} />
            <StatCard label="New providers" value={d.kpis.newProviders} delta={d.kpis.newProvidersDelta} hint={`${d.totals.verifiedBusinesses} verified businesses`} icon={Wrench} tone="amber" />
            <StatCard label="Active providers" value={d.kpis.activeProviders} hint="took at least one booking" icon={CheckCircle2} tone="emerald" />
            <StatCard label="Marketplace rating" value={d.kpis.rating.toFixed(2)} hint={`${d.kpis.ratingCount.toLocaleString()} reviews`} icon={Star} tone="amber" />
            <StatCard label="Published services" value={d.totals.publishedServices} hint={`${d.kpis.cancelled} cancellations in the period`} icon={BadgeCheck} tone="rose" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title={d.kpis.gmv !== null ? "Revenue" : "Orders"} description={d.kpis.gmv !== null ? "Gross bookings and platform revenue" : "Orders placed"} className="flex flex-col lg:col-span-2" bodyClassName="flex flex-1 flex-col">
              <div className="h-[260px] w-full lg:h-auto lg:min-h-[260px] lg:flex-1">
                {d.kpis.gmv !== null
                  ? <AreaTrend height="100%" data={d.trend.map((t) => ({ label: t.label, gmv: t.gmv ?? 0, revenue: t.revenue ?? 0 }))} money series={[{ key: "gmv", label: "GMV" }, { key: "revenue", label: "Revenue", color: "#10b981" }]} />
                  : <AreaTrend height="100%" data={d.trend.map((t) => ({ label: t.label, orders: t.orders }))} series={[{ key: "orders", label: "Orders" }]} />}
              </div>
            </Panel>
            <Panel title="Needs attention" description="Items waiting on an admin">
              {d.needsAttention.length === 0 ? <p className="text-sm text-muted-foreground">Nothing in your queues.</p> : (
                <ul className="space-y-1.5">{d.needsAttention.map((a) => (
                  <li key={a.key}><Link href={a.href} className="flex items-center gap-3 rounded-md border border-border/80 px-3 py-2 transition-colors hover:border-border hover:bg-muted/30">
                    <span className="flex-1 text-xs font-semibold sm:text-sm">{a.label}{!!a.urgent && <span className="ml-2 rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">{a.urgent} {a.urgentLabel}</span>}</span>
                    <span className={cn("rounded px-2 py-0.5 text-xs font-bold tabular-nums", a.count ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{a.count}</span>
                  </Link></li>))}</ul>)}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Orders & signups" description="Orders placed and new customers per period" className="lg:col-span-2">
              <BarCompare data={d.trend.map((t) => ({ label: t.label, orders: t.orders, customers: t.newCustomers }))} series={[{ key: "orders", label: "Orders" }, { key: "customers", label: "New customers", color: "#f59e0b" }]} height={240} />
            </Panel>
            <Panel title="Top categories" description="By bookings value">
              {d.topCategories.length === 0 ? <p className="text-sm text-muted-foreground">No bookings in this period.</p> : (() => {
                const max = Math.max(1, ...d.topCategories.map((c) => c.gmv ?? c.orders));
                return <ul className="space-y-4">{d.topCategories.map((c) => <li key={c.id ?? c.name}><div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{c.name}</span><span className="text-muted-foreground">{c.orders} orders{c.gmv !== undefined ? ` · ${fmt(c.gmv, d.currency)}` : ""}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${((c.gmv ?? c.orders) / max) * 100}%` }} /></div></li>)}</ul>;
              })()}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {d.topProviders.length > 0 && (
              <Panel title="Top providers" description="By bookings value" className="lg:col-span-2" bodyClassName="p-0">
                <ul>{d.topProviders.map((p, i) => <li key={p.id} className="flex items-center gap-3 border-b border-border/50 px-6 py-4 last:border-0"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-sm font-extrabold text-primary">{i + 1}</span><Link href={`/providers/${p.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">{p.name}</Link><span className="text-xs text-muted-foreground">{p.orders} orders</span><span className="w-24 text-right text-sm font-bold">{fmt(p.gmv, d.currency)}</span></li>)}</ul>
              </Panel>
            )}
            <Panel title="Quick actions" className={d.topProviders.length > 0 ? "" : "lg:col-span-3"}>
              <div className="grid gap-2">{[
                { label: "Review verification requests", href: "/verifications", icon: BadgeCheck }, { label: "Invite an admin user", href: "/staff", icon: UserPlus },
                { label: "Add a category", href: "/categories", icon: Plus }, { label: "Approve payouts", href: "/payouts", icon: Banknote }, { label: "Platform settings", href: "/settings", icon: Wrench },
              ].map((a) => <Link key={a.label} href={a.href} className="flex items-center gap-3 rounded-md border border-border/70 px-3.5 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><a.icon className="h-5 w-5" /></span>{a.label}<ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" /></Link>)}</div>
            </Panel>
          </div>
        </div>)}
    </AdminPage>
  );
}
