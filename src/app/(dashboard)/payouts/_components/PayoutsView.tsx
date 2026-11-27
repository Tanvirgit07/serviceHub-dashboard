"use client";

import { useState } from "react";
import { Banknote, CheckCheck, CalendarClock, Landmark } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPage, Panel, PageHeader, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PAYOUTS, type Payout, type PayoutStatus } from "@/data/financeData";
import { PROVIDERS, getProvider } from "@/data/adminData";
import { USE_BACKEND_PAYMENTS } from "@/lib/backend";
import PayoutsLive from "./PayoutsLive";

const labels: Record<PayoutStatus, string> = { REQUESTED: "Requests", SCHEDULED: "Scheduled", PAID: "Paid", FAILED: "Failed" };

function PayoutsDummy() {
  const [rows, setRows] = useState<Payout[]>(PAYOUTS);
  const [tab, setTab] = useState<PayoutStatus>("REQUESTED");
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<{ p: Payout; mode: "reject" | "paid" } | null>(null);
  const [schedule, setSchedule] = useState("weekly");
  const [minPayout, setMinPayout] = useState("50");

  const count = (s: PayoutStatus) => rows.filter((r) => r.status === s).length;
  const sum = (s: PayoutStatus) => rows.filter((r) => r.status === s).reduce((t, r) => t + r.amount, 0);
  const liabilities = PROVIDERS.reduce((t, p) => t + p.earnings * 0.08, 0);

  const patch = (ids: string[], status: PayoutStatus, extra: Partial<Payout> = {}) => setRows((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, status, ...extra } : r)));
  const processBatch = () => {
    const eligible = selected.filter((id) => rows.find((r) => r.id === id)?.status === "REQUESTED");
    if (!eligible.length) return toast.error("Select payout requests to process");
    patch(eligible, "SCHEDULED"); toast.success(`${eligible.length} payouts scheduled for the next run`); setSelected([]);
  };

  const columns: Column<Payout>[] = [
    { key: "id", header: "Payout", sortable: true, value: (r) => r.id, render: (r) => <div><p className="font-semibold">{r.id}</p><p className="text-xs text-muted-foreground">{r.reference}</p></div> },
    { key: "provider", header: "Provider", render: (r) => <PersonCell name={getProvider(r.providerId)?.name ?? r.providerId} avatar={getProvider(r.providerId)?.avatar} /> },
    { key: "method", header: "Method", sortable: true, value: (r) => r.method, render: (r) => <span className="inline-flex items-center gap-1.5 text-sm"><Landmark className="h-4 w-4 text-muted-foreground" />{r.method}</span> },
    { key: "amount", header: "Amount", align: "right", sortable: true, value: (r) => r.amount, render: (r) => <span className="font-semibold">{money(r.amount)}</span> },
    { key: "date", header: "Requested", sortable: true, value: (r) => r.requestedAt, render: (r) => <span className="text-sm text-muted-foreground">{shortDate(r.requestedAt)}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status === "REQUESTED" ? "PENDING" : r.status} label={r.status === "REQUESTED" ? "Requested" : undefined} /> },
    { key: "actions", header: "", align: "right", render: (r) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        {r.status === "REQUESTED" && (<><Button size="sm" onClick={() => { patch([r.id], "SCHEDULED"); toast.success("Payout approved & scheduled"); }}>Approve</Button><Button size="sm" variant="outline" onClick={() => setDialog({ p: r, mode: "reject" })}>Reject</Button></>)}
        {r.status === "SCHEDULED" && <Button size="sm" onClick={() => setDialog({ p: r, mode: "paid" })}>Mark paid</Button>}
        {r.status === "FAILED" && <Button size="sm" variant="outline" onClick={() => { patch([r.id], "SCHEDULED"); toast.success("Payout re-scheduled"); }}>Retry</Button>}
      </div>) },
  ];

  return (
    <AdminPage>
      <PageHeader title="Payouts" description="Approve provider withdrawals and track what the platform owes." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending payouts" value={money(sum("REQUESTED"))} icon={Banknote} tone="amber" hint={`${count("REQUESTED")} requests`} />
        <StatCard label="Scheduled" value={money(sum("SCHEDULED"))} icon={CalendarClock} hint={`${count("SCHEDULED")} in next run`} />
        <StatCard label="Paid this month" value={money(sum("PAID"))} icon={CheckCheck} tone="emerald" delta={6.8} />
        <StatCard label="Provider liabilities" value={money(liabilities)} icon={Landmark} tone="violet" hint="unwithdrawn balances" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Tabs value={tab} onChange={(v) => { setTab(v as PayoutStatus); setSelected([]); }} items={(Object.keys(labels) as PayoutStatus[]).map((s) => ({ value: s, label: labels[s], count: count(s) }))} />
          <DataTable key={tab} rows={rows.filter((r) => r.status === tab)} columns={columns} pageSize={8} searchPlaceholder="Search payout, provider, reference…" selectable={tab === "REQUESTED"} onSelectionChange={setSelected}
            searchText={(r) => `${r.id} ${r.reference} ${getProvider(r.providerId)?.name}`} empty="No payouts in this tab"
            filters={[{ key: "method", label: "Method", get: (r) => r.method, options: ["Bank transfer", "bKash", "Nagad"].map((m) => ({ value: m, label: m })) }]}
            toolbar={tab === "REQUESTED" && selected.length > 0 ? <Button className="h-10 rounded-xl" onClick={processBatch}><CheckCheck className="h-4 w-4" />Process {selected.length} selected</Button> : undefined} />
        </div>
        <Panel title="Payout schedule" description="When approved payouts are sent" className="h-fit">
          <div className="space-y-5">
            <div className="space-y-2"><label className="text-sm font-semibold">Frequency</label>
              <Select value={schedule} onValueChange={setSchedule}>
                <SelectTrigger aria-label="Payout frequency" className="h-12 rounded-xl text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="daily">Daily</SelectItem><SelectItem value="weekly">Weekly (Sunday)</SelectItem><SelectItem value="biweekly">Every 2 weeks</SelectItem><SelectItem value="monthly">Monthly</SelectItem></SelectContent>
              </Select></div>
            <div className="space-y-2"><label className="text-sm font-semibold">Minimum payout ($)</label>
              <Input type="number" value={minPayout} onChange={(e) => setMinPayout(e.target.value)} className="h-12 rounded-xl text-base" /></div>
            <Button className="h-11 w-full rounded-xl" onClick={() => toast.success("Payout schedule saved")}>Save schedule</Button>
          </div>
        </Panel>
      </div>

      <ConfirmDialog open={dialog?.mode === "reject"} onOpenChange={(o) => !o && setDialog(null)} title="Reject payout request" description={dialog ? `${money(dialog.p.amount)} for ${getProvider(dialog.p.providerId)?.name}` : undefined}
        withReason destructive confirmLabel="Reject" reasonLabel="Reason shown to provider" onConfirm={() => { if (dialog) { patch([dialog.p.id], "FAILED"); toast.success("Payout rejected"); } setDialog(null); }} />
      <ConfirmDialog open={dialog?.mode === "paid"} onOpenChange={(o) => !o && setDialog(null)} title="Mark payout as paid" description={dialog ? `Confirm ${money(dialog.p.amount)} was sent via ${dialog.p.method}.` : undefined}
        withReason reasonLabel="Transaction note (optional)" confirmLabel="Mark paid" onConfirm={() => { if (dialog) { patch([dialog.p.id], "PAID"); toast.success("Payout marked as paid"); } setDialog(null); }} />
    </AdminPage>
  );
}

export default function PayoutsView() {
  return USE_BACKEND_PAYMENTS ? <PayoutsLive /> : <PayoutsDummy />;
}
