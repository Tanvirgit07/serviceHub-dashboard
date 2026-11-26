"use client";

import { useState } from "react";
import { Check, Crown, Pencil, Plus, Repeat, TrendingDown, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, Panel, PageHeader, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { AreaTrend } from "@/components/admin/charts";
import { INITIAL_PLANS, MRR_TREND, SUBSCRIPTIONS, type Plan, type Subscription } from "@/data/subscriptionsData";
import { getProvider } from "@/data/adminData";

const blank: Plan = { id: "", name: "", monthly: 0, yearly: 0, commissionDiscount: 0, maxServices: 10, maxStaff: 3, features: [], active: true, description: "" };

export default function SubscriptionsView() {
  const [plans, setPlans] = useState<Plan[]>(INITIAL_PLANS);
  const [subs, setSubs] = useState<Subscription[]>(SUBSCRIPTIONS);
  const [edit, setEdit] = useState<(Plan & { featuresText: string }) | null>(null);
  const [change, setChange] = useState<Subscription | null>(null);
  const [newPlan, setNewPlan] = useState("");
  const [cancel, setCancel] = useState<Subscription | null>(null);

  const planOf = (id: string) => plans.find((p) => p.id === id);
  const mrrOf = (s: Subscription) => (s.status === "ACTIVE" ? (s.cycle === "Monthly" ? planOf(s.planId)?.monthly ?? 0 : (planOf(s.planId)?.yearly ?? 0) / 12) : 0);
  const mrr = subs.reduce((t, s) => t + mrrOf(s), 0);
  const active = subs.filter((s) => s.status === "ACTIVE").length;
  const trials = subs.filter((s) => s.status === "TRIALING").length;
  const churned = subs.filter((s) => s.status === "CANCELLED" || s.status === "EXPIRED").length;
  const churn = ((churned / Math.max(1, subs.length)) * 100).toFixed(1);

  const openEdit = (p?: Plan) => setEdit({ ...(p ?? blank), featuresText: (p?.features ?? []).join("\n") });
  const savePlan = () => {
    if (!edit) return;
    if (!edit.name.trim()) return toast.error("Plan name is required");
    const { featuresText, ...rest } = edit;
    const plan: Plan = { ...rest, id: edit.id || `plan-${Date.now()}`, features: featuresText.split("\n").map((f) => f.trim()).filter(Boolean) };
    setPlans((ps) => (edit.id ? ps.map((p) => (p.id === plan.id ? plan : p)) : [...ps, plan]));
    toast.success(edit.id ? "Plan updated" : "Plan created"); setEdit(null);
  };

  const columns: Column<Subscription>[] = [
    { key: "id", header: "Subscription", sortable: true, value: (r) => r.id, render: (r) => <span className="font-semibold">{r.id}</span> },
    { key: "provider", header: "Provider", render: (r) => <PersonCell name={getProvider(r.providerId)?.name ?? r.providerId} avatar={getProvider(r.providerId)?.avatar} /> },
    { key: "plan", header: "Plan", sortable: true, value: (r) => planOf(r.planId)?.name ?? "", render: (r) => <Badge variant={r.planId === "plan-business" ? "purple" : r.planId === "plan-pro" ? "info" : "muted"}>{planOf(r.planId)?.name}</Badge> },
    { key: "status", header: "Status", sortable: true, value: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    { key: "cycle", header: "Billing", value: (r) => r.cycle },
    { key: "started", header: "Started", sortable: true, value: (r) => r.startedAt, render: (r) => <span className="text-sm text-muted-foreground">{shortDate(r.startedAt)}</span> },
    { key: "renews", header: "Renews", sortable: true, value: (r) => r.renewsAt, render: (r) => <span className="text-sm text-muted-foreground">{r.status === "ACTIVE" || r.status === "TRIALING" ? shortDate(r.renewsAt) : "—"}</span> },
    { key: "mrr", header: "MRR", align: "right", sortable: true, value: (r) => mrrOf(r), render: (r) => <span className="font-semibold">{money(mrrOf(r))}</span> },
    { key: "actions", header: "", align: "right", render: (r) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        <Button size="sm" variant="outline" onClick={() => { setChange(r); setNewPlan(r.planId); }}>Change plan</Button>
        {(r.status === "ACTIVE" || r.status === "TRIALING") && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setCancel(r)}>Cancel</Button>}
        {(r.status === "CANCELLED" || r.status === "EXPIRED") && <Button size="sm" onClick={() => { setSubs((s) => s.map((x) => (x.id === r.id ? { ...x, status: "ACTIVE" } : x))); toast.success("Subscription reactivated"); }}>Reactivate</Button>}
      </div>) },
  ];

  return (
    <AdminPage>
      <PageHeader title="Subscriptions" description="Manage provider plans and see recurring revenue." actions={<Button className="h-11 rounded-xl px-5" onClick={() => openEdit()}><Plus className="h-4 w-4" />New plan</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly recurring revenue" value={money(mrr)} delta={8.1} icon={Repeat} />
        <StatCard label="Active subscriptions" value={active} icon={Users} tone="emerald" hint={`of ${subs.length} providers`} />
        <StatCard label="Churn" value={`${churn}%`} icon={TrendingDown} tone="rose" hint="cancelled or expired" />
        <StatCard label="In trial" value={trials} icon={Crown} tone="amber" hint="14-day trials" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((p) => (
          <div key={p.id} className={`relative flex flex-col rounded-3xl border bg-card p-6 shadow-2xs transition-all hover:-translate-y-1 hover:shadow-lg ${p.popular ? "border-primary ring-2 ring-primary/20" : "border-border/70"} ${p.active ? "" : "opacity-60"}`}>
            {p.popular && <Badge className="absolute -top-3 left-6 px-3 py-1 text-xs">Most popular</Badge>}
            <div className="flex items-start justify-between"><div><h3 className="text-xl font-extrabold">{p.name}</h3><p className="mt-1 text-3xl font-extrabold">{money(p.monthly)}<span className="text-sm font-normal text-muted-foreground"> /mo</span></p><p className="text-xs text-muted-foreground">{money(p.yearly)} billed yearly</p></div>
              <Switch checked={p.active} onCheckedChange={(v) => { setPlans((ps) => ps.map((x) => (x.id === p.id ? { ...x, active: v } : x))); toast.success(`${p.name} ${v ? "enabled" : "disabled"}`); }} aria-label={`Toggle ${p.name}`} /></div>
            {p.description && <RichText html={p.description} className="mt-4 text-sm leading-relaxed text-muted-foreground" />}
            <ul className="mt-4 flex-1 space-y-2.5 text-sm">{p.features.map((f) => <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</li>)}</ul>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border/70 pt-4 text-center"><div><p className="text-base font-bold">{p.maxServices}</p><p className="text-xs text-muted-foreground">services</p></div><div><p className="text-base font-bold">{p.maxStaff}</p><p className="text-xs text-muted-foreground">staff</p></div><div><p className="text-base font-bold">-{p.commissionDiscount}%</p><p className="text-xs text-muted-foreground">commission</p></div></div>
            <Button variant="outline" className="mt-5 h-11 rounded-xl" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" />Edit plan</Button>
          </div>
        ))}
      </div>

      <Panel title="MRR trend" description="Recurring revenue over the last 6 months"><AreaTrend data={MRR_TREND} series={[{ key: "mrr", label: "MRR" }]} money height={220} /></Panel>

      <DataTable rows={subs} columns={columns} pageSize={8} searchPlaceholder="Search provider or subscription…" searchText={(r) => `${r.id} ${getProvider(r.providerId)?.name}`}
        filters={[
          { key: "status", label: "Status", get: (r) => r.status, options: ["ACTIVE", "TRIALING", "EXPIRED", "CANCELLED"].map((s) => ({ value: s, label: s[0] + s.slice(1).toLowerCase() })) },
          { key: "plan", label: "Plan", get: (r) => r.planId, options: plans.map((p) => ({ value: p.id, label: p.name })) },
        ]} />

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-2xl">
          {edit && (<>
            <DialogHeader><DialogTitle>{edit.id ? `Edit ${edit.name}` : "Create plan"}</DialogTitle><DialogDescription>Changes apply to new billing cycles.</DialogDescription></DialogHeader>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2"><label className="text-sm font-semibold">Plan name</label><Input className="h-12 rounded-xl" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
              <div className="space-y-2"><label className="text-sm font-semibold">Monthly price ($)</label><Input className="h-12 rounded-xl" type="number" min="0" value={edit.monthly} onChange={(e) => setEdit({ ...edit, monthly: Number(e.target.value) })} /></div>
              <div className="space-y-2"><label className="text-sm font-semibold">Yearly price ($)</label><Input className="h-12 rounded-xl" type="number" min="0" value={edit.yearly} onChange={(e) => setEdit({ ...edit, yearly: Number(e.target.value) })} /></div>
              <div className="space-y-2"><label className="text-sm font-semibold">Max services</label><Input className="h-12 rounded-xl" type="number" min="1" value={edit.maxServices} onChange={(e) => setEdit({ ...edit, maxServices: Number(e.target.value) })} /></div>
              <div className="space-y-2"><label className="text-sm font-semibold">Max staff</label><Input className="h-12 rounded-xl" type="number" min="1" value={edit.maxStaff} onChange={(e) => setEdit({ ...edit, maxStaff: Number(e.target.value) })} /></div>
              <div className="space-y-2 sm:col-span-2"><label className="text-sm font-semibold">Commission discount (%)</label><Input className="h-12 rounded-xl" type="number" min="0" max="20" value={edit.commissionDiscount} onChange={(e) => setEdit({ ...edit, commissionDiscount: Number(e.target.value) })} /></div>
              <div className="space-y-2 sm:col-span-2"><label className="text-sm font-semibold">Description</label><RichTextEditor value={edit.description ?? ""} onChange={(html) => setEdit((e) => (e ? { ...e, description: html } : e))} placeholder="Describe who this plan is for…" minHeight={130} /></div>
              <div className="space-y-2 sm:col-span-2"><label className="text-sm font-semibold">Features (one per line)</label><Textarea className="min-h-[120px] rounded-xl" value={edit.featuresText} onChange={(e) => setEdit({ ...edit, featuresText: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><Switch checked={!!edit.popular} onCheckedChange={(v) => setEdit({ ...edit, popular: v })} />Highlight as most popular</label>
            </div>
            <DialogFooter><Button variant="outline" className="h-11 rounded-xl" onClick={() => setEdit(null)}>Cancel</Button><Button className="h-11 rounded-xl px-6" onClick={savePlan}>Save plan</Button></DialogFooter>
          </>)}
        </DialogContent>
      </Dialog>

      <Dialog open={!!change} onOpenChange={(o) => !o && setChange(null)}>
        <DialogContent className="rounded-3xl">
          {change && (<>
            <DialogHeader><DialogTitle>Change plan</DialogTitle><DialogDescription>{getProvider(change.providerId)?.name} · currently {planOf(change.planId)?.name}</DialogDescription></DialogHeader>
            <div className="space-y-2">{plans.filter((p) => p.active || p.id === change.planId).map((p) => (
              <label key={p.id} className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 ${newPlan === p.id ? "border-primary bg-primary/5" : "border-border"}`}>
                <span className="flex items-center gap-2 text-sm font-medium"><input type="radio" className="accent-primary" checked={newPlan === p.id} onChange={() => setNewPlan(p.id)} />{p.name}</span><span className="text-sm text-muted-foreground">{money(p.monthly)}/mo</span></label>))}</div>
            <DialogFooter><Button variant="outline" onClick={() => setChange(null)}>Cancel</Button><Button onClick={() => { setSubs((s) => s.map((x) => (x.id === change.id ? { ...x, planId: newPlan } : x))); toast.success("Plan changed"); setChange(null); }}>Apply</Button></DialogFooter>
          </>)}
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!cancel} onOpenChange={(o) => !o && setCancel(null)} title="Cancel subscription?" description="The provider keeps access until the end of the current period." withReason destructive confirmLabel="Cancel subscription"
        onConfirm={() => { if (cancel) { setSubs((s) => s.map((x) => (x.id === cancel.id ? { ...x, status: "CANCELLED" } : x))); toast.success("Subscription cancelled"); } setCancel(null); }} />
    </AdminPage>
  );
}
