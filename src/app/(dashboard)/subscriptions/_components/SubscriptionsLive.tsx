"use client";

import { useState } from "react";
import { Check, Crown, Loader2, Pencil, Plus, Receipt, Repeat, Search, TrendingDown, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { AdminPage, PageHeader, Panel, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { AreaTrend } from "@/components/admin/charts";
import { LIMIT, ListState, NoteDialog, Pager, card, th, useDebounced } from "../../_finance/parts";
import type { AdminPlan, AdminSubscription, Interval, PlanInput } from "@/features/subscriptions/api";
import { useAdminInvoices, useAdminPlans, useAdminSubscriptions, useSubscriptionAdminActions } from "@/features/subscriptions/hooks";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
const blank: PlanInput & { featuresText: string } = { name: "", description: "", monthlyPrice: 0, yearlyPrice: 0, commissionDiscount: 0, maxServices: 10, maxStaff: 3, features: [], trialDays: 0, isActive: true, isPopular: false, featuresText: "" };
const planBadge = (key: string) => <Badge variant={key === "business" ? "purple" : key === "pro" ? "info" : "muted"}>{key}</Badge>;

/** Subscriptions backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_SUBSCRIPTIONS=true). */
export default function SubscriptionsLive() {
  const act = useSubscriptionAdminActions();
  const plans = useAdminPlans();
  const [tab, setTab] = useState<"subs" | "invoices">("subs");
  const [status, setStatus] = useState("all");
  const [planId, setPlanId] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const dSearch = useDebounced(search);
  const q = useAdminSubscriptions({ page, limit: LIMIT, search: dSearch.trim() || undefined, status: status === "all" ? undefined : status, planId: planId === "all" ? undefined : planId, sort: "newest" });
  const [invPage, setInvPage] = useState(1);
  const [invStatus, setInvStatus] = useState("PENDING");
  const inv = useAdminInvoices({ page: invPage, limit: LIMIT, status: invStatus === "all" ? undefined : invStatus });
  const [edit, setEdit] = useState<(PlanInput & { id?: string; featuresText: string; isDefault?: boolean }) | null>(null);
  const [change, setChange] = useState<AdminSubscription | null>(null);
  const [newPlan, setNewPlan] = useState("");
  const [newInterval, setNewInterval] = useState<Interval>("MONTHLY");
  const [cancel, setCancel] = useState<AdminSubscription | null>(null);
  const [react, setReact] = useState<AdminSubscription | null>(null);
  const [pay, setPay] = useState<{ id: string; number: string } | null>(null);
  const [voidInv, setVoidInv] = useState<{ id: string; number: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rows = q.data?.data ?? [];
  const meta = q.data?.meta;
  const s = meta?.stats;
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const close = () => { setCancel(null); setReact(null); setPay(null); setVoidInv(null); setError(null); };
  const onErr = (e: Error) => setError(e.message);

  const openEdit = (p?: AdminPlan) => setEdit(p ? { id: p.id, name: p.name, description: p.description, monthlyPrice: p.monthlyPrice, yearlyPrice: p.yearlyPrice, commissionDiscount: p.commissionDiscount, maxServices: p.maxServices, maxStaff: p.maxStaff, features: p.features, trialDays: p.trialDays, isActive: p.isActive, isPopular: p.isPopular, isDefault: p.isDefault, featuresText: p.features.join("\n") } : { ...blank });
  const savePlan = () => {
    if (!edit) return;
    if (edit.name.trim().length < 2) return toast.error("Plan name is required");
    const { featuresText, id, isDefault: _d, ...rest } = edit;
    void _d;
    const data = { ...rest, features: featuresText.split("\n").map((f) => f.trim()).filter(Boolean) };
    if (id) act.updatePlan.mutate({ id, data }, { onSuccess: () => setEdit(null) });
    else act.createPlan.mutate(data, { onSuccess: () => setEdit(null) });
  };
  const num = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <AdminPage>
      <PageHeader title="Subscriptions" description="Manage provider plans, confirm payments and watch recurring revenue." actions={<Button className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold" onClick={() => openEdit()}><Plus className="h-4 w-4" />New plan</Button>} />
      {q.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Monthly recurring revenue" value={money(s?.mrr ?? 0)} icon={Repeat} hint="active paid subscriptions" />
          <StatCard label="Active subscriptions" value={s?.active ?? 0} icon={Users} tone="emerald" hint={`of ${meta?.totalProviders ?? 0} providers`} />
          <StatCard label="Churn (30 days)" value={`${s?.churnRate ?? 0}%`} icon={TrendingDown} tone="rose" hint={`${s?.churned30d ?? 0} cancelled or expired`} />
          <StatCard label="In trial" value={s?.trialing ?? 0} icon={Crown} tone="amber" hint="free trials running" />
        </div>
      )}

      {plans.isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {(plans.data ?? []).map((p) => (
            <div key={p.id} className={`relative flex flex-col rounded-md border bg-card p-6 ${p.isPopular ? "border-primary ring-2 ring-primary/20" : "border-border/70"} ${p.isActive ? "" : "opacity-60"}`}>
              {p.isPopular && <Badge className="absolute -top-3 left-6 px-3 py-1 text-xs">Most popular</Badge>}
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="text-xl font-bold">{p.name}{p.isDefault && <span className="ml-2 align-middle text-xs font-semibold text-muted-foreground">default</span>}</h3>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{money(p.monthlyPrice)}<span className="text-sm font-normal text-muted-foreground">/mo · {money(p.yearlyPrice)}/yr</span></p></div>
                <Switch checked={p.isActive} disabled={p.isDefault || act.updatePlan.isPending} onCheckedChange={(v) => act.updatePlan.mutate({ id: p.id, data: { isActive: v } })} aria-label={`Toggle ${p.name}`} />
              </div>
              {p.description && <RichText html={p.description} className="mt-4 text-sm leading-relaxed text-muted-foreground" />}
              <ul className="mt-4 flex-1 space-y-2.5 text-sm">{p.features.map((f) => <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</li>)}</ul>
              <div className="mt-4 grid grid-cols-4 gap-2 border-t border-border/70 pt-4 text-center"><div><p className="text-base font-bold">{p.maxServices}</p><p className="text-[11px] text-muted-foreground">services</p></div><div><p className="text-base font-bold">{p.maxStaff}</p><p className="text-[11px] text-muted-foreground">staff</p></div><div><p className="text-base font-bold">{p.commissionDiscount}%</p><p className="text-[11px] text-muted-foreground">commission off</p></div><div><p className="text-base font-bold">{p.subscribers}</p><p className="text-[11px] text-muted-foreground">subscribers</p></div></div>
              <Button variant="outline" className="mt-5 h-9 rounded-md text-xs font-semibold" onClick={() => openEdit(p)}><Pencil className="h-3.5 w-3.5" />Edit plan</Button>
            </div>
          ))}
        </div>
      )}

      <Panel title="Revenue" description="Paid subscription invoices over the last 6 months">
        {q.isLoading ? (
          <div className="h-[220px] animate-pulse rounded-md bg-muted" />
        ) : (
          <AreaTrend data={(meta?.trend ?? []).map((t) => ({ label: t.label, revenue: t.revenue }))} series={[{ key: "revenue", label: "Revenue" }]} money height={220} />
        )}
      </Panel>

      <Tabs value={tab} onChange={(v) => setTab(v as typeof tab)} items={[{ value: "subs", label: "Subscriptions", count: meta?.total ?? 0 }, { value: "invoices", label: "Invoices", count: inv.data?.meta.pending ?? 0 }]} />

      {tab === "subs" ? (
        <div className={card}>
          <div className="flex flex-col gap-3 border-b border-border/60 p-4 lg:flex-row lg:items-center">
            <div className="relative w-full lg:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search provider or SUB number…" aria-label="Search" className="h-9 rounded-md bg-muted/30 pl-9 text-sm" /></div>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <Select value={status} onValueChange={reset(setStatus)}><SelectTrigger aria-label="Status" className="h-9 w-[150px] rounded-md"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any status</SelectItem>{["ACTIVE", "TRIALING", "EXPIRED", "CANCELLED"].map((x) => <SelectItem key={x} value={x}>{x[0] + x.slice(1).toLowerCase()}</SelectItem>)}</SelectContent></Select>
              <Select value={planId} onValueChange={reset(setPlanId)}><SelectTrigger aria-label="Plan" className="h-9 w-[150px] rounded-md"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any plan</SelectItem>{(plans.data ?? []).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
            </div>
          </div>
          <ListState q={q} rows={rows.length} noun="subscriptions">
            <div className="overflow-x-auto"><table className="w-full min-w-[960px] text-left text-sm">
              <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Subscription</th><th className={th}>Provider</th><th className={th}>Plan</th><th className={th}>Status</th><th className={th}>Billing</th><th className={th}>Renews</th><th className={`${th} text-right`}>MRR</th><th className={`${th} text-right`}>Actions</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.id} className="border-b border-border/50 last:border-0">
                  <td className="px-5 py-4"><p className="font-semibold">{r.number}</p><p className="text-xs text-muted-foreground">since {day(r.startedAt)}</p></td>
                  <td className="px-5 py-4"><p className="text-sm font-semibold">{r.provider.name}</p><p className="text-xs text-muted-foreground">{r.provider.email}</p></td>
                  <td className="px-5 py-4">{planBadge(r.plan.key)}{r.pendingPlan && <p className="mt-1 text-[11px] text-muted-foreground">→ {r.pendingPlan.name} at renewal</p>}</td>
                  <td className="px-5 py-4"><StatusBadge status={r.status} />{r.cancelAtPeriodEnd && <p className="mt-1 text-[11px] text-amber-600">ends {day(r.currentPeriodEnd)}</p>}</td>
                  <td className="px-5 py-4 text-sm capitalize text-muted-foreground">{r.interval.toLowerCase()}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-muted-foreground">{r.status === "ACTIVE" || r.status === "TRIALING" ? day(r.currentPeriodEnd) : "—"}</td>
                  <td className="px-5 py-4 text-right font-semibold">{money(r.mrr)}</td>
                  <td className="px-5 py-4 text-right"><div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => { setChange(r); setNewPlan(r.plan.id); setNewInterval(r.interval); setError(null); }}>Change plan</Button>
                    {(r.status === "ACTIVE" || r.status === "TRIALING") && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { setError(null); setCancel(r); }}>Cancel</Button>}
                    {(r.status === "CANCELLED" || r.status === "EXPIRED") && <Button size="sm" onClick={() => { setError(null); setReact(r); }}>Reactivate</Button>}
                  </div></td>
                </tr>))}</tbody></table></div>
          </ListState>
          <Pager meta={meta} page={page} onPage={setPage} />
        </div>
      ) : (
        <div className={card}>
          <div className="flex items-center gap-2 border-b border-border/60 p-4 sm:p-5"><Receipt className="h-4 w-4 text-muted-foreground" />
            <Select value={invStatus} onValueChange={(v) => { setInvStatus(v); setInvPage(1); }}><SelectTrigger aria-label="Invoice status" className="h-11 w-[170px] rounded-md"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PENDING">Waiting for payment</SelectItem><SelectItem value="PAID">Paid</SelectItem><SelectItem value="VOID">Void</SelectItem><SelectItem value="all">All</SelectItem></SelectContent></Select></div>
          <ListState q={inv} rows={inv.data?.data.length ?? 0} noun="invoices">
            <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
              <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Invoice</th><th className={th}>Provider</th><th className={th}>Plan</th><th className={`${th} text-right`}>Amount</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr></thead>
              <tbody>{(inv.data?.data ?? []).map((i) => (
                <tr key={i.id} className="border-b border-border/50 last:border-0">
                  <td className="px-5 py-4"><p className="font-semibold">{i.number}</p><p className="text-xs text-muted-foreground">{i.subscription} · {day(i.createdAt)}</p></td>
                  <td className="px-5 py-4 text-sm font-semibold">{i.provider.name}</td>
                  <td className="px-5 py-4 text-sm">{i.planName} <span className="text-xs capitalize text-muted-foreground">({i.interval.toLowerCase()})</span></td>
                  <td className="px-5 py-4 text-right font-semibold">{money(i.amount)}{i.credit > 0 && <p className="text-xs font-normal text-muted-foreground">after {money(i.credit)} credit</p>}</td>
                  <td className="px-5 py-4"><StatusBadge status={i.status === "PENDING" ? "PENDING" : i.status} label={i.status === "PENDING" ? "Waiting" : undefined} />{i.reference && <p className="mt-1 text-[11px] text-muted-foreground">{i.reference}</p>}</td>
                  <td className="px-5 py-4 text-right">{i.status === "PENDING" && <div className="flex justify-end gap-1.5"><Button size="sm" onClick={() => { setError(null); setPay({ id: i.id, number: i.number }); }}>Mark as paid</Button><Button size="sm" variant="outline" onClick={() => { setError(null); setVoidInv({ id: i.id, number: i.number }); }}>Void</Button></div>}</td>
                </tr>))}</tbody></table></div>
          </ListState>
          <Pager meta={inv.data?.meta} page={invPage} onPage={setInvPage} />
        </div>
      )}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-md sm:max-w-2xl">
          {edit && (<>
            <DialogHeader><DialogTitle>{edit.id ? `Edit ${edit.name}` : "Create plan"}</DialogTitle><DialogDescription>Limits and prices apply to everyone on the plan from the next action / billing cycle.</DialogDescription></DialogHeader>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2"><label className="block text-xs font-semibold">Plan name</label><Input className="h-9 rounded-md text-sm" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
              <div className="space-y-1.5"><label className="block text-xs font-semibold">Monthly price</label><Input className="h-9 rounded-md text-sm" type="number" min="0" disabled={edit.isDefault} value={edit.monthlyPrice} onChange={(e) => setEdit({ ...edit, monthlyPrice: num(e.target.value) })} /></div>
              <div className="space-y-1.5"><label className="block text-xs font-semibold">Yearly price</label><Input className="h-9 rounded-md text-sm" type="number" min="0" disabled={edit.isDefault} value={edit.yearlyPrice} onChange={(e) => setEdit({ ...edit, yearlyPrice: num(e.target.value) })} /></div>
              <div className="space-y-1.5"><label className="block text-xs font-semibold">Max services</label><Input className="h-9 rounded-md text-sm" type="number" min="1" value={edit.maxServices} onChange={(e) => setEdit({ ...edit, maxServices: num(e.target.value) })} /></div>
              <div className="space-y-1.5"><label className="block text-xs font-semibold">Max team members</label><Input className="h-9 rounded-md text-sm" type="number" min="1" value={edit.maxStaff} onChange={(e) => setEdit({ ...edit, maxStaff: num(e.target.value) })} /></div>
              <div className="space-y-1.5"><label className="block text-xs font-semibold">Commission discount (points)</label><Input className="h-9 rounded-md text-sm" type="number" min="0" max="20" step="0.5" value={edit.commissionDiscount} onChange={(e) => setEdit({ ...edit, commissionDiscount: num(e.target.value) })} /></div>
              <div className="space-y-1.5"><label className="block text-xs font-semibold">Free trial (days, 0 = none)</label><Input className="h-9 rounded-md text-sm" type="number" min="0" max="90" value={edit.trialDays} onChange={(e) => setEdit({ ...edit, trialDays: num(e.target.value) })} /></div>
              <div className="space-y-1.5 sm:col-span-2"><label className="block text-xs font-semibold">Description</label><RichTextEditor value={edit.description ?? ""} onChange={(html) => setEdit((e) => (e ? { ...e, description: html } : e))} placeholder="What does this plan offer?" minHeight={110} /></div>
              <div className="space-y-1.5 sm:col-span-2"><label className="block text-xs font-semibold">Features (one per line)</label><Textarea className="min-h-[110px] rounded-md text-sm" value={edit.featuresText} onChange={(e) => setEdit({ ...edit, featuresText: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm"><Switch checked={edit.isActive} disabled={edit.isDefault} onCheckedChange={(v) => setEdit({ ...edit, isActive: v })} />Active (visible to providers)</label>
              <label className="flex items-center gap-2 text-sm"><Switch checked={edit.isPopular} onCheckedChange={(v) => setEdit({ ...edit, isPopular: v })} />Highlight as most popular</label>
            </div>
            <DialogFooter><Button variant="outline" className="h-9 rounded-md text-xs font-semibold" onClick={() => setEdit(null)}>Cancel</Button><Button className="h-9 rounded-md px-5 text-xs font-semibold" disabled={act.createPlan.isPending || act.updatePlan.isPending} onClick={savePlan}>Save plan</Button></DialogFooter>
          </>)}
        </DialogContent>
      </Dialog>

      {change && (
        <NoteDialog title={`Change plan — ${change.provider.name}`} description={`Currently ${change.plan.name} (${change.interval.toLowerCase()}). The change is immediate and free; the provider is told.`} fieldLabel="Reason (shown to the provider)" confirmLabel="Change plan" required pending={act.change.isPending} error={error} onCancel={() => { setChange(null); setError(null); }}
          onConfirm={(note) => act.change.mutate({ ref: change.number, planId: newPlan, interval: newInterval, reason: note ?? "" }, { onSuccess: () => { setChange(null); setError(null); }, onError: onErr })}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select value={newPlan} onValueChange={setNewPlan}><SelectTrigger aria-label="New plan" className="h-12 rounded-md"><SelectValue /></SelectTrigger><SelectContent>{(plans.data ?? []).filter((p) => !p.isDefault && (p.isActive || p.id === change.plan.id)).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
            <Select value={newInterval} onValueChange={(v) => setNewInterval(v as Interval)}><SelectTrigger aria-label="Interval" className="h-12 rounded-md"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MONTHLY">Monthly</SelectItem><SelectItem value="YEARLY">Yearly</SelectItem></SelectContent></Select>
          </div>
        </NoteDialog>
      )}
      {cancel && <NoteDialog title={`Cancel ${cancel.number}?`} description="By default the provider keeps the plan until the end of the period." fieldLabel="Reason" confirmLabel="Cancel at period end" destructive required pending={act.cancel.isPending} error={error} onCancel={close}
        onConfirm={(note) => act.cancel.mutate({ ref: cancel.number, reason: note ?? "" }, { onSuccess: close, onError: onErr })}>
        <Button variant="outline" size="sm" className="w-fit rounded-md text-destructive" disabled={act.cancel.isPending} onClick={() => { const r = window.prompt("Cancel immediately — reason (at least 3 characters):"); if (r && r.trim().length >= 3) act.cancel.mutate({ ref: cancel.number, reason: r.trim(), immediately: true }, { onSuccess: close, onError: onErr }); }}>Cancel immediately instead</Button></NoteDialog>}
      {react && <NoteDialog title={`Reactivate ${react.number}?`} description="Starts a fresh period at no charge (a goodwill / correction tool)." fieldLabel="Reason" confirmLabel="Reactivate" required pending={act.reactivate.isPending} error={error} onCancel={close}
        onConfirm={(note) => act.reactivate.mutate({ ref: react.number, reason: note ?? "" }, { onSuccess: close, onError: onErr })} />}
      {pay && <NoteDialog title={`Confirm payment of ${pay.number}`} description="Only after the money has really arrived. The provider's plan becomes active at once." fieldLabel="Payment reference (transaction ID)" single required minLength={3} maxLength={80} confirmLabel="Mark as paid" pending={act.markPaid.isPending} error={error} onCancel={close}
        onConfirm={(note) => act.markPaid.mutate({ id: pay.id, reference: note ?? "" }, { onSuccess: close, onError: onErr })} />}
      {voidInv && <NoteDialog title={`Void ${voidInv.number}?`} description="The provider is not charged and the plan is not activated." fieldLabel="Reason" confirmLabel="Void invoice" destructive required pending={act.voidInvoice.isPending} error={error} onCancel={close}
        onConfirm={(note) => act.voidInvoice.mutate({ id: voidInv.id, reason: note ?? "" }, { onSuccess: close, onError: onErr })} />}
    </AdminPage>
  );
}
