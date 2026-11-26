"use client";

import { useMemo, useState } from "react";
import { BarChart3, Download, FileText, Repeat, ShoppingBag, Users, Wallet, Coins } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminPage, Panel, PageHeader, PersonCell, StatCard, money } from "@/components/admin/ui";
import { AreaTrend, BarCompare, Donut, LineTrend } from "@/components/admin/charts";
import { CATEGORIES, ORDERS, PROVIDERS, SERVICES, getProvider } from "@/data/adminData";
import { downloadCsv, makeRng } from "@/data/a3Rng";
import { Pills } from "../../_components/kit-a";

type Range = "30d" | "90d" | "6m" | "12m";
const RANGES: Record<Range, { label: string; labels: string[]; scale: number }> = {
  "30d": { label: "Last 30 days", labels: ["W1", "W2", "W3", "W4"], scale: 0.25 },
  "90d": { label: "Last 90 days", labels: ["Sep W1", "Sep W3", "Oct W1", "Oct W3", "Nov W1", "Nov W3"], scale: 0.5 },
  "6m": { label: "Last 6 months", labels: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"], scale: 1 },
  "12m": { label: "Last 12 months", labels: ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"], scale: 1.9 },
};
const CITY_DATA = [["Dhaka", 68], ["Chattogram", 14], ["Sylhet", 7], ["Gazipur", 5], ["Khulna", 3], ["Rajshahi", 3]] as const;
const FUNNEL = [["Visits", 100], ["Searched a service", 62], ["Viewed service details", 41], ["Started booking", 18], ["Paid booking", 12]] as const;

export default function ReportsView() {
  const [range, setRange] = useState<Range>("6m");
  const cfg = RANGES[range];

  const series = useMemo(() => {
    const R = makeRng(range.length * 977 + cfg.labels.length);
    const n = cfg.labels.length;
    return cfg.labels.map((label, i) => {
      const growth = 1 + i / n;
      const gmv = Math.round(((18000 + R.between(0, 3000)) * growth * cfg.scale * 6) / n);
      return { label, gmv, revenue: Math.round(gmv * 0.11), orders: Math.round((gmv / 52) * 1), customers: Math.round((40 + R.between(0, 12)) * growth * cfg.scale * 2), providers: Math.round((4 + R.between(0, 3)) * growth * cfg.scale * 2) };
    });
  }, [range, cfg]);

  const total = (k: "gmv" | "revenue" | "orders" | "customers" | "providers") => series.reduce((s, x) => s + x[k], 0);
  const gmv = total("gmv"), orders = total("orders");
  const repeat = 38 + (range === "12m" ? 6 : range === "6m" ? 3 : 0);

  const byCategory = useMemo(() => CATEGORIES.slice(0, 6).map((c, i) => ({ name: c.name, value: Math.round(gmv * [0.26, 0.22, 0.17, 0.14, 0.1, 0.07][i]) })), [gmv]);
  const topProviders = useMemo(() => {
    const m = new Map<string, { gmv: number; orders: number }>();
    ORDERS.forEach((o) => { const v = m.get(o.providerId) ?? { gmv: 0, orders: 0 }; v.gmv += o.amount; v.orders += 1; m.set(o.providerId, v); });
    return Array.from(m, ([id, v]) => ({ id, ...v, gmv: Math.round(v.gmv * cfg.scale * 6), orders: Math.round(v.orders * cfg.scale * 3) })).sort((a, b) => b.gmv - a.gmv).slice(0, 5);
  }, [cfg]);
  const topServices = useMemo(() => [...SERVICES].filter((s) => s.status === "PUBLISHED").sort((a, b) => b.orders - a.orders).slice(0, 5), []);

  const reports = [
    { name: "Revenue report", desc: "GMV, commission and fees by period", rows: () => [["Period", "GMV", "Revenue", "Orders"], ...series.map((s) => [s.label, s.gmv, s.revenue, s.orders])] },
    { name: "Provider performance", desc: "Orders, GMV and rating per provider", rows: () => [["Provider", "Orders", "GMV", "Rating"], ...PROVIDERS.map((p) => [p.name, p.jobs, p.earnings, p.rating])] },
    { name: "Tax summary", desc: "VAT collected on platform fees", rows: () => [["Period", "Platform fees", "VAT (15%)"], ...series.map((s) => [s.label, s.revenue, Math.round(s.revenue * 0.15)])] },
    { name: "Refund report", desc: "Refunds issued and reasons", rows: () => [["Order", "Amount", "Status"], ...ORDERS.filter((o) => o.paymentStatus === "REFUNDED").map((o) => [o.number, o.amount, o.paymentStatus])] },
  ];

  return (
    <AdminPage>
      <PageHeader title="Analytics & Reports" description="Understand how the marketplace is performing and export the numbers."
        actions={<Pills value={range} onChange={(v) => setRange(v as Range)} items={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: RANGES[r].label }))} />} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Gross merchandise value" value={money(gmv)} delta={12.4} hint={cfg.label} icon={Wallet} />
        <StatCard label="Platform revenue" value={money(total("revenue"))} delta={9.8} hint="commission + fees" icon={Coins} tone="emerald" />
        <StatCard label="Orders" value={orders.toLocaleString()} delta={7.1} icon={ShoppingBag} tone="violet" />
        <StatCard label="Avg. order value" value={money(gmv / Math.max(1, orders))} delta={2.3} icon={BarChart3} tone="amber" />
        <StatCard label="New users" value={(total("customers") + total("providers")).toLocaleString()} delta={14.6} hint={`${total("providers")} providers`} icon={Users} />
        <StatCard label="Repeat customer rate" value={`${repeat}%`} delta={3.2} icon={Repeat} tone="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Revenue" description="GMV vs platform revenue"><AreaTrend data={series} series={[{ key: "gmv", label: "GMV" }, { key: "revenue", label: "Revenue", color: "#10b981" }]} money height={280} /></Panel>
        <Panel title="Orders" description="Completed orders per period"><BarCompare data={series} series={[{ key: "orders", label: "Orders" }]} height={280} /></Panel>
        <Panel title="User growth" description="New customers and providers"><LineTrend data={series} series={[{ key: "customers", label: "Customers" }, { key: "providers", label: "Providers", color: "#f59e0b" }]} height={260} /></Panel>
        <Panel title="GMV by category"><Donut data={byCategory} height={240} /></Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Top providers" bodyClassName="p-0" className="lg:col-span-2">
          <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><thead><tr className="border-b border-border/70 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className="px-6 py-4">Provider</th><th className="px-6 py-4 text-right">Orders</th><th className="px-6 py-4 text-right">GMV</th></tr></thead>
            <tbody>{topProviders.map((p) => <tr key={p.id} className="border-b border-border/50 last:border-0"><td className="px-6 py-4"><PersonCell name={getProvider(p.id)?.name ?? p.id} sub={`Rating ${getProvider(p.id)?.rating}`} avatar={getProvider(p.id)?.avatar} /></td><td className="px-6 py-4 text-right">{p.orders}</td><td className="px-6 py-4 text-right font-semibold">{money(p.gmv)}</td></tr>)}</tbody></table></div>
        </Panel>
        <Panel title="Geography" description="Share of orders by city">
          <div className="space-y-3">{CITY_DATA.map(([city, pct]) => <div key={city}><div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{city}</span><span className="text-muted-foreground">{pct}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div></div>)}</div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Top services" bodyClassName="p-0">
          <ul>{topServices.map((s, i) => <li key={s.id} className="flex items-center gap-3 border-b border-border/50 px-6 py-4 last:border-0"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">{i + 1}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{s.title}</p><p className="text-xs text-muted-foreground">{s.category} · {getProvider(s.providerId)?.name}</p></div><span className="text-sm font-semibold">{s.orders} orders</span></li>)}</ul>
        </Panel>
        <Panel title="Conversion funnel" description="From visit to paid booking">
          <div className="space-y-2.5">{FUNNEL.map(([label, pct], i) => <div key={label}><div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{label}</span><span className="text-muted-foreground">{pct}%{i > 0 && ` · ${Math.round((pct / FUNNEL[i - 1][1]) * 100)}% of previous`}</span></div><div className="h-8 overflow-hidden rounded-xl bg-muted"><div className="h-full rounded-xl bg-primary" style={{ width: `${pct}%`, opacity: 1 - i * 0.14 }} /></div></div>)}</div>
        </Panel>
      </div>

      <Panel title="Report library" description="Generate and download CSV reports for the selected range">
        <div className="grid gap-3 sm:grid-cols-2">{reports.map((r) => (
          <div key={r.name} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 p-5 transition-all hover:border-primary/40 hover:shadow-sm">
            <div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><FileText className="h-5 w-5" /></div><div><p className="text-base font-bold">{r.name}</p><p className="text-sm text-muted-foreground">{r.desc}</p></div></div>
            <Button className="h-10 rounded-xl" variant="outline" onClick={() => { downloadCsv(`${r.name.toLowerCase().replace(/\s+/g, "-")}-${range}.csv`, r.rows()); toast.success(`${r.name} downloaded`); }}><Download className="h-4 w-4" />Generate</Button>
          </div>))}</div>
      </Panel>
    </AdminPage>
  );
}
