"use client";

import { useMemo, useState } from "react";
import { Download, Percent, Plus, Save, Trash2, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AdminPage, Panel, PageHeader, PersonCell, StatCard, money } from "@/components/admin/ui";
import { BarCompare, Donut } from "@/components/admin/charts";
import { CATEGORIES, ORDERS, PROVIDERS, REVENUE_TREND, getProvider, getService } from "@/data/adminData";
import { INITIAL_OVERRIDES, INITIAL_TIERS, type ProviderOverride, type Tier } from "@/data/financeData";
import { downloadCsv } from "@/data/a3Rng";
import { USE_BACKEND_PAYMENTS } from "@/lib/backend";
import CommissionsLive from "./CommissionsLive";

function CommissionsDummy() {
  const [tab, setTab] = useState("settings");
  const [defaultRate, setDefaultRate] = useState("10");
  const [minFee, setMinFee] = useState("1.50");
  const [catRates, setCatRates] = useState<Record<string, string>>(Object.fromEntries(CATEGORIES.map((c) => [c.id, String(c.commissionRate)])));
  const [overrides, setOverrides] = useState<ProviderOverride[]>(INITIAL_OVERRIDES);
  const [tiersOn, setTiersOn] = useState(true);
  const [tiers, setTiers] = useState<Tier[]>(INITIAL_TIERS);
  const [newOv, setNewOv] = useState({ providerId: "", rate: "", reason: "" });
  const [dirty, setDirty] = useState(false);
  const touch = () => setDirty(true);

  const save = () => {
    const bad = [defaultRate, ...Object.values(catRates)].some((v) => Number(v) < 0 || Number(v) > 50 || v === "");
    if (bad) return toast.error("Rates must be between 0 and 50%");
    setDirty(false);
    toast.success("Commission settings saved");
  };
  const addOverride = () => {
    const rate = Number(newOv.rate);
    if (!newOv.providerId || !rate || rate < 0 || rate > 50) return toast.error("Choose a provider and a valid rate");
    if (overrides.some((o) => o.providerId === newOv.providerId)) return toast.error("That provider already has an override");
    setOverrides((o) => [...o, { providerId: newOv.providerId, rate, reason: newOv.reason || "Custom agreement" }]);
    setNewOv({ providerId: "", rate: "", reason: "" }); touch();
  };

  /* ------------------------------- reports ------------------------------- */
  const earned = ORDERS.filter((o) => o.paymentStatus === "PAID").reduce((s, o) => s + o.commission, 0);
  const pendingC = ORDERS.filter((o) => o.paymentStatus === "PENDING").reduce((s, o) => s + o.commission, 0);
  const avgRate = (ORDERS.reduce((s, o) => s + (o.commission / Math.max(1, o.amount - 5)) * 100, 0) / ORDERS.length).toFixed(1);
  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    ORDERS.filter((o) => o.paymentStatus === "PAID").forEach((o) => { const c = getService(o.serviceId)?.category ?? "Other"; m.set(c, (m.get(c) ?? 0) + o.commission); });
    return Array.from(m, ([name, value]) => ({ name, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, []);
  const byProvider = useMemo(() => {
    const m = new Map<string, { commission: number; orders: number }>();
    ORDERS.filter((o) => o.paymentStatus === "PAID").forEach((o) => { const v = m.get(o.providerId) ?? { commission: 0, orders: 0 }; v.commission += o.commission; v.orders += 1; m.set(o.providerId, v); });
    return Array.from(m, ([id, v]) => ({ id, ...v })).sort((a, b) => b.commission - a.commission).slice(0, 6);
  }, []);

  const exportCsv = () => { downloadCsv("commission-report.csv", [["Provider", "Orders", "Commission"], ...byProvider.map((p) => [getProvider(p.id)?.name ?? p.id, p.orders, p.commission.toFixed(2)])]); toast.success("Report exported"); };

  return (
    <AdminPage>
      <PageHeader title="Commissions" description="Control how much the platform earns on each order and review what it has earned."
        actions={tab === "settings" ? <Button className="h-11 rounded-xl px-5" onClick={save} disabled={!dirty}><Save className="h-4 w-4" />Save changes</Button> : <Button variant="outline" className="h-11 rounded-xl" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>} />
      <Tabs value={tab} onChange={setTab} items={[{ value: "settings", label: "Commission settings" }, { value: "reports", label: "Reports" }]} />

      {tab === "settings" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Platform defaults" description="Applied when no category, tier or override matches">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><label className="text-sm font-semibold">Default commission (%)</label><Input className="h-12 rounded-xl text-base" type="number" min="0" max="50" value={defaultRate} onChange={(e) => { setDefaultRate(e.target.value); touch(); }} /></div>
              <div className="space-y-2"><label className="text-sm font-semibold">Minimum fee per order ($)</label><Input className="h-12 rounded-xl text-base" type="number" min="0" step="0.5" value={minFee} onChange={(e) => { setMinFee(e.target.value); touch(); }} /></div>
            </div>
          </Panel>

          <Panel title="Tiered rate by monthly volume" description="Providers earn lower rates as their volume grows"
            action={<Switch checked={tiersOn} onCheckedChange={(v) => { setTiersOn(v); touch(); }} aria-label="Enable tiers" />}>
            <div className={tiersOn ? "space-y-2" : "pointer-events-none space-y-2 opacity-50"}>
              {tiers.map((t, i) => (
                <div key={t.id} className="flex items-center gap-2">
                  <span className="w-16 text-sm font-medium text-muted-foreground">Tier {i + 1}</span>
                  <div className="relative flex-1"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">≥ $</span><Input type="number" className="h-11 rounded-xl pl-11" value={t.minVolume} onChange={(e) => { setTiers((ts) => ts.map((x) => (x.id === t.id ? { ...x, minVolume: Number(e.target.value) } : x))); touch(); }} /></div>
                  <div className="relative w-28"><Input type="number" className="h-11 rounded-xl pr-8" value={t.rate} onChange={(e) => { setTiers((ts) => ts.map((x) => (x.id === t.id ? { ...x, rate: Number(e.target.value) } : x))); touch(); }} /><Percent className="absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" /></div>
                  <Button variant="ghost" size="icon-sm" disabled={tiers.length <= 1} onClick={() => { setTiers((ts) => ts.filter((x) => x.id !== t.id)); touch(); }} aria-label="Remove tier"><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button variant="outline" className="h-10 rounded-xl" onClick={() => { setTiers((ts) => [...ts, { id: `t${Date.now()}`, minVolume: (ts.at(-1)?.minVolume ?? 0) + 3000, rate: 6 }]); touch(); }}><Plus className="h-4 w-4" />Add tier</Button>
            </div>
          </Panel>

          <Panel title="Rate per category" description="Overrides the default for every service in the category">
            <div className="space-y-2">
              {CATEGORIES.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background px-4 py-3">
                  <div><p className="text-sm font-semibold">{c.name}</p><p className="text-xs text-muted-foreground">{c.subcategories.length} subcategories</p></div>
                  <div className="relative w-28"><Input type="number" className="h-11 rounded-xl pr-8" min="0" max="50" value={catRates[c.id]} onChange={(e) => { setCatRates((r) => ({ ...r, [c.id]: e.target.value })); touch(); }} /><Percent className="absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" /></div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Provider overrides" description="Special rates negotiated with individual providers">
            <div className="space-y-2">
              {overrides.length === 0 && <p className="text-sm text-muted-foreground">No overrides yet.</p>}
              {overrides.map((o) => (
                <div key={o.providerId} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background px-4 py-3">
                  <PersonCell name={getProvider(o.providerId)?.name ?? o.providerId} sub={o.reason} avatar={getProvider(o.providerId)?.avatar} />
                  <div className="flex items-center gap-2"><span className="text-base font-extrabold text-primary">{o.rate}%</span><Button variant="ghost" size="icon-sm" onClick={() => { setOverrides((x) => x.filter((p) => p.providerId !== o.providerId)); touch(); }} aria-label="Remove override"><Trash2 className="h-4 w-4" /></Button></div>
                </div>
              ))}
              <div className="grid gap-3 rounded-2xl border border-dashed border-border p-4 sm:grid-cols-[1fr_100px]">
                <Select value={newOv.providerId || undefined} onValueChange={(v) => setNewOv((n) => ({ ...n, providerId: v }))}>
                  <SelectTrigger aria-label="Provider" className="h-12 rounded-xl text-sm"><SelectValue placeholder="Select provider…" /></SelectTrigger>
                  <SelectContent>{PROVIDERS.filter((p) => !overrides.some((o) => o.providerId === p.id)).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
                <Input type="number" placeholder="%" className="h-12 rounded-xl" value={newOv.rate} onChange={(e) => setNewOv((n) => ({ ...n, rate: e.target.value }))} />
                <Input placeholder="Reason (optional)" className="h-12 rounded-xl sm:col-span-2" value={newOv.reason} onChange={(e) => setNewOv((n) => ({ ...n, reason: e.target.value }))} />
                <Button variant="outline" className="h-11 rounded-xl sm:col-span-2" onClick={addOverride}><Plus className="h-4 w-4" />Add override</Button>
              </div>
            </div>
          </Panel>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Commission earned" value={money(earned)} delta={11.2} icon={Wallet} tone="emerald" hint="from paid orders" />
            <StatCard label="Average rate" value={`${avgRate}%`} icon={Percent} hint="across all orders" />
            <StatCard label="Pending commission" value={money(pendingC)} icon={TrendingUp} tone="amber" hint="orders awaiting payment" />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Commission by month" className="lg:col-span-2"><BarCompare data={REVENUE_TREND} series={[{ key: "commission", label: "Commission" }]} money height={260} /></Panel>
            <Panel title="By category"><Donut data={byCategory.map((c) => ({ ...c, value: Math.round(c.value) }))} /></Panel>
          </div>
          <Panel title="Top providers by commission" bodyClassName="p-0">
            <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className="px-6 py-4">Provider</th><th className="px-6 py-4 text-right">Orders</th><th className="px-6 py-4 text-right">Commission</th></tr></thead>
              <tbody>{byProvider.map((p) => (<tr key={p.id} className="border-b border-border/50 last:border-0"><td className="px-6 py-4"><PersonCell name={getProvider(p.id)?.name ?? p.id} avatar={getProvider(p.id)?.avatar} /></td><td className="px-6 py-4 text-right">{p.orders}</td><td className="px-6 py-4 text-right font-semibold">{money(p.commission)}</td></tr>))}</tbody></table></div>
          </Panel>
        </>
      )}
    </AdminPage>
  );
}

export default function CommissionsView() {
  return USE_BACKEND_PAYMENTS ? <CommissionsLive /> : <CommissionsDummy />;
}
