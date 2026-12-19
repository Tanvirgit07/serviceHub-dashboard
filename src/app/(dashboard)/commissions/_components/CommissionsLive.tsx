"use client";

import { useState } from "react";
import { Loader2, Pencil, Percent, Plus, Search, Trash2, TrendingUp, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, EmptyState, PageHeader, Panel, StatCard, money } from "@/components/admin/ui";
import { BarCompare, Donut } from "@/components/admin/charts";
import { LIMIT, ListState, Pager, ProviderPicker, card, th, useDebounced } from "../../_finance/parts";
import type { ApiCommissionRule, RuleInput } from "@/features/payments/api";
import { dayOnly, loadMessage, monthLabel } from "@/features/payments/adapter";
import { useCommissionCategories, useCommissionReport, useCommissionRules, useCreateRule, useDeleteRule, useUpdateRule } from "@/features/payments/hooks";

const SCOPE: Record<ApiCommissionRule["scope"], string> = { provider_category: "Provider + category", provider: "Provider", category: "Category" };
const toLocal = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const toIso = (local: string) => (local ? new Date(local).toISOString() : null);

function RuleDialog({ rule, onClose }: { rule: ApiCommissionRule | null; onClose: () => void }) {
  const editing = !!rule;
  const cats = useCommissionCategories();
  const create = useCreateRule();
  const update = useUpdateRule();
  const [provider, setProvider] = useState<{ id: string; name: string } | null>(rule?.provider ?? null);
  const [categoryId, setCategoryId] = useState(rule?.category?.id ?? "none");
  const [rate, setRate] = useState(rule ? String(rule.rate) : "");
  const [reason, setReason] = useState(rule?.reason ?? "");
  const [startsAt, setStartsAt] = useState(toLocal(rule?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocal(rule?.endsAt ?? null));
  const [active, setActive] = useState(rule?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const pending = create.isPending || update.isPending;

  const submit = () => {
    const r = Number(rate);
    if (rate.trim() === "" || !Number.isFinite(r) || r < 0 || r > 50) return setError("Rate must be between 0 and 50.");
    if (Math.round(r * 100) !== r * 100 && Math.abs(Math.round(r * 100) - r * 100) > 1e-6) return setError("Rate can have at most 2 decimals.");
    if (!editing && !provider && categoryId === "none") return setError("Choose a provider, a category, or both.");
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) return setError("The end must be after the start.");
    setError(null);
    const cb = { onSuccess: onClose, onError: (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong") };
    if (rule) update.mutate({ id: rule.id, data: { rate: r, reason: reason.trim(), startsAt: toIso(startsAt), endsAt: toIso(endsAt), active } }, cb);
    else {
      const body: RuleInput = { rate: r, reason: reason.trim() || undefined, active, startsAt: toIso(startsAt) ?? undefined, endsAt: toIso(endsAt) ?? undefined };
      if (provider) body.providerId = provider.id;
      if (categoryId !== "none") body.categoryId = categoryId;
      create.mutate(body, cb);
    }
  };
  const lbl = "text-sm font-semibold";
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-md sm:max-w-lg">
        <DialogHeader><DialogTitle>{editing ? "Edit commission rule" : "New commission rule"}</DialogTitle>
          <DialogDescription>{editing ? "The provider and category of a rule cannot be changed — create a new rule instead." : "Pick a provider, a category, or both. A more specific rule wins over a broader one."}</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><span className={lbl}>Provider</span>
              {editing ? <p className="flex h-12 items-center text-sm">{rule?.provider?.name ?? "Any provider"}</p> : <ProviderPicker value={provider} onChange={setProvider} placeholder="Any provider…" />}</div>
            <div className="space-y-2"><span className={lbl}>Category</span>
              {editing ? <p className="flex h-12 items-center text-sm">{rule?.category?.name ?? "Any category"}</p> : (
                <Select value={categoryId} onValueChange={setCategoryId}><SelectTrigger aria-label="Category" className="h-12 rounded-md text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="none">Any category</SelectItem>{(cats.data ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>)}</div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><label htmlFor="rule-rate" className={lbl}>Commission rate (%, 0–50)</label><Input id="rule-rate" type="number" min="0" max="50" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} className="h-12 rounded-md" /></div>
            <div className="flex items-end gap-3 pb-3"><Switch checked={active} onCheckedChange={setActive} aria-label="Active" /><span className="text-sm font-medium">{active ? "Active" : "Inactive"}</span></div>
          </div>
          <div className="space-y-2"><label htmlFor="rule-reason" className={lbl}>Reason <span className="font-normal text-muted-foreground">(optional)</span></label><Input id="rule-reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Launch campaign" className="h-12 rounded-md" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><label htmlFor="rule-start" className={lbl}>Valid from <span className="font-normal text-muted-foreground">(optional)</span></label><Input id="rule-start" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="h-12 rounded-md" /></div>
            <div className="space-y-2"><label htmlFor="rule-end" className={lbl}>Valid until <span className="font-normal text-muted-foreground">(optional)</span></label><Input id="rule-end" type="datetime-local" value={endsAt} min={startsAt || undefined} onChange={(e) => setEndsAt(e.target.value)} className="h-12 rounded-md" /></div>
          </div>
          {error && <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" className="h-11 rounded-md" disabled={pending} onClick={onClose}>Cancel</Button>
          <Button className="h-11 gap-2 rounded-md px-6" disabled={pending} onClick={submit}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{editing ? "Save changes" : "Create rule"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ rule, onClose }: { rule: ApiCommissionRule; onClose: () => void }) {
  const del = useDeleteRule();
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open onOpenChange={(o) => !o && !del.isPending && onClose()}>
      <DialogContent className="rounded-md sm:max-w-lg">
        <DialogHeader><DialogTitle>Delete this rule?</DialogTitle><DialogDescription>{rule.rate}% for {[rule.provider?.name, rule.category?.name].filter(Boolean).join(" · ")}. Orders from now on fall back to the next matching rule or the platform default.</DialogDescription></DialogHeader>
        {error && <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" className="h-11 rounded-md" disabled={del.isPending} onClick={onClose}>Keep rule</Button>
          <Button variant="destructive" className="h-11 gap-2 rounded-md px-6" disabled={del.isPending} onClick={() => del.mutate(rule.id, { onSuccess: onClose, onError: (e) => setError(loadMessage(e)) })}>{del.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Delete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Rules() {
  const [search, setSearch] = useState("");
  const [provider, setProvider] = useState<{ id: string; name: string } | null>(null);
  const [categoryId, setCategoryId] = useState("all");
  const [active, setActive] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<ApiCommissionRule | "new" | null>(null);
  const [deleting, setDeleting] = useState<ApiCommissionRule | null>(null);
  const cats = useCommissionCategories();
  const dSearch = useDebounced(search);
  const q = useCommissionRules({ page, limit: LIMIT, search: dSearch.trim() || undefined, providerId: provider?.id, categoryId: categoryId === "all" ? undefined : categoryId, active: active === "all" ? undefined : active });
  const update = useUpdateRule();
  const rows = q.data?.data ?? [];
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const rate = q.data?.meta?.defaultRate;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Platform default" value={rate === undefined ? "—" : `${rate}%`} icon={Percent} hint="used when no rule matches (Settings → Commission)" />
        <StatCard label="Rules" value={q.data?.meta?.total ?? 0} icon={TrendingUp} tone="violet" hint="provider+category ▶ provider ▶ category ▶ category rate ▶ default" />
      </div>
      <div className={card}>
        <div className="flex flex-col gap-3 border-b border-border/60 p-4 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search reason, provider, category…" aria-label="Search" className="h-9 rounded-md bg-muted/30 pl-9 text-sm" />
          </div>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <ProviderPicker value={provider} onChange={reset(setProvider)} />
            <Select value={categoryId} onValueChange={reset(setCategoryId)}><SelectTrigger aria-label="Category" className="h-9 min-w-[160px] rounded-md text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">Category: All</SelectItem>{(cats.data ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
            <Select value={active} onValueChange={reset(setActive)}><SelectTrigger aria-label="Active" className="h-9 min-w-[140px] rounded-md text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">Status: All</SelectItem><SelectItem value="true">Active</SelectItem><SelectItem value="false">Inactive</SelectItem></SelectContent></Select>
            <Button className="ml-auto h-9 gap-1.5 rounded-md px-4 text-xs font-semibold" onClick={() => setEditing("new")}><Plus className="h-4 w-4" />New rule</Button>
          </div>
        </div>
        <ListState q={q} rows={rows.length} noun="commission rules">
          <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left text-sm">
            <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Applies to</th><th className={th}>Scope</th><th className={`${th} text-right`}>Rate</th><th className={th}>Validity</th><th className={th}>Active</th><th className={th} /></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-b border-border/50 last:border-0">
                <td className="px-5 py-4"><p className="font-semibold">{[r.provider?.name, r.category?.name].filter(Boolean).join(" · ")}</p>{r.reason && <p className="text-xs text-muted-foreground">{r.reason}</p>}</td>
                <td className="px-5 py-4"><span className="inline-flex rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-semibold">{SCOPE[r.scope]}</span></td>
                <td className="px-5 py-4 text-right text-base font-extrabold text-primary">{r.rate}%</td>
                <td className="px-5 py-4 text-sm text-muted-foreground">{r.startsAt || r.endsAt ? `${r.startsAt ? dayOnly(r.startsAt) : "Always"} → ${r.endsAt ? dayOnly(r.endsAt) : "no end"}` : "Always"}</td>
                <td className="px-5 py-4"><Switch checked={r.active} disabled={update.isPending} aria-label={`Toggle ${r.active ? "off" : "on"}`} onCheckedChange={(v) => update.mutate({ id: r.id, data: { active: v } })} /></td>
                <td className="px-5 py-4 text-right"><div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label="Edit rule" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Delete rule" onClick={() => setDeleting(r)}><Trash2 className="h-4 w-4" /></Button></div></td>
              </tr>))}</tbody></table></div>
        </ListState>
        <Pager meta={q.data?.meta} page={page} onPage={setPage} />
      </div>
      {editing && <RuleDialog key={editing === "new" ? "new" : editing.id} rule={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteDialog rule={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}

function Report() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const q = useCommissionReport({ from: from || undefined, to: to || undefined });
  const d = q.data;
  const bad = from && to && from > to;
  if (q.isError) return <EmptyState icon={Percent} title="Could not load the report" description={loadMessage(q.error)} />;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>Period</span>
        <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} aria-label="Report from" className="h-9 w-[150px] rounded-md text-sm" />
        <span>to</span>
        <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="Report to" className="h-9 w-[150px] rounded-md text-sm" />
        {(from || to) && <Button variant="ghost" size="sm" className="h-9 rounded-md" onClick={() => { setFrom(""); setTo(""); }}>Clear</Button>}
        {bad && <span className="text-rose-600">Start date must be before the end date.</span>}
      </div>
      {q.isLoading || (q.isFetching && q.isPlaceholderData) || !d ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-2" />
            <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Commission earned" value={money(d.totals.revenue)} icon={Wallet} tone="emerald" hint="from paid orders" />
            <StatCard label="Average rate" value={`${d.totals.averageRate}%`} icon={Percent} hint={`platform default ${d.settings.defaultRate}%`} />
            <StatCard label="Orders" value={d.totals.orders} icon={TrendingUp} tone="violet" hint="with commission" />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Commission by month" className="lg:col-span-2"><BarCompare data={d.monthly.map((m) => ({ label: monthLabel(m.month), revenue: m.revenue }))} series={[{ key: "revenue", label: "Commission" }]} money height={260} /></Panel>
            <Panel title="By category">{d.byCategory.length ? <Donut data={d.byCategory.map((c) => ({ name: c.name, value: c.revenue }))} /> : <p className="text-sm text-muted-foreground">No data for this period.</p>}</Panel>
          </div>
          <Panel title="Top providers by commission" bodyClassName="p-0">
            <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className="px-6 py-4">Provider</th><th className="px-6 py-4 text-right">Orders</th><th className="px-6 py-4 text-right">Commission</th></tr></thead>
              <tbody>{d.byProvider.map((p) => (<tr key={p.id} className="border-b border-border/50 last:border-0"><td className="px-6 py-4 font-medium">{p.name}</td><td className="px-6 py-4 text-right">{p.orders}</td><td className="px-6 py-4 text-right font-semibold">{money(p.revenue)}</td></tr>))}
                {d.byProvider.length === 0 && <tr><td colSpan={3} className="px-6 py-8 text-center text-muted-foreground">No data for this period.</td></tr>}</tbody></table></div>
          </Panel>
        </>
      )}
    </div>
  );
}

/** Commission rules + report backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_PAYMENTS=true). */
export default function CommissionsLive() {
  const [tab, setTab] = useState("rules");
  return (
    <AdminPage>
      <PageHeader title="Commissions" description="Rules that override the platform default commission, and what the platform has earned." />
      <Tabs value={tab} onChange={setTab} items={[{ value: "rules", label: "Commission rules" }, { value: "reports", label: "Reports" }]} />
      {tab === "rules" ? <Rules /> : <Report />}
    </AdminPage>
  );
}
