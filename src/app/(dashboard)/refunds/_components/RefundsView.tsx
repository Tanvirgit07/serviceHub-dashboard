"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCheck, ShieldCheck, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { isRichTextEmpty, stripHtml } from "@/lib/richText";
import { AdminPage, Panel, PageHeader, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { REFUNDS, customerName, providerName, type Refund, type RefundStatus } from "@/data/financeData";
import { getCustomer, TODAY } from "@/data/adminData";
import { USE_BACKEND_PAYMENTS } from "@/lib/backend";
import RefundsLive from "./RefundsLive";

const label: Record<RefundStatus, string> = { REQUESTED: "Requested", APPROVED: "Approved", REJECTED: "Rejected", PROCESSED: "Processed" };
const ageDays = (iso: string) => Math.max(0, Math.round((new Date(`${TODAY}T00:00:00Z`).getTime() - new Date(`${iso}T00:00:00Z`).getTime()) / 86400000));

function RefundsDummy() {
  const [rows, setRows] = useState<Refund[]>(REFUNDS);
  const [tab, setTab] = useState<RefundStatus>("REQUESTED");
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState<{ r: Refund; mode: "approve" | "reject" } | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const count = (s: RefundStatus) => rows.filter((r) => r.status === s).length;
  const requestedValue = rows.filter((r) => r.status === "REQUESTED").reduce((s, r) => s + r.amount, 0);
  const processed = rows.filter((r) => r.status === "PROCESSED").reduce((s, r) => s + r.amount, 0);

  const update = (ids: string[], status: RefundStatus, patch: Partial<Refund> = {}) => setRows((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, status, ...patch } : r)));

  const open = (r: Refund, mode: "approve" | "reject") => { setTarget({ r, mode }); setAmount(String(r.amount)); setReason(""); };
  const submit = () => {
    if (!target) return;
    if (target.mode === "approve") {
      const v = Number(amount);
      if (!v || v <= 0 || v > target.r.originalAmount) return toast.error(`Enter an amount between 0.01 and ${money(target.r.originalAmount)}`);
      update([target.r.id], "APPROVED", { amount: v });
      toast.success(`Refund ${v < target.r.originalAmount ? "partially " : ""}approved — ${money(v)}`);
    } else {
      if (isRichTextEmpty(reason)) return toast.error("Please add a reason");
      update([target.r.id], "REJECTED", { note: reason });
      toast.success("Refund rejected");
    }
    setTarget(null);
  };
  const bulkApprove = () => { update(selected, "APPROVED"); toast.success(`${selected.length} refunds approved`); setSelected([]); };

  const columns: Column<Refund>[] = [
    { key: "id", header: "Refund", sortable: true, value: (r) => r.id, render: (r) => <div><p className="font-semibold">{r.id}</p><Link href={`/orders/${r.orderId}`} onClick={(e) => e.stopPropagation()} className="text-xs text-primary hover:underline">{r.orderNumber}</Link></div> },
    { key: "customer", header: "Customer", render: (r) => <PersonCell name={customerName(r.customerId)} avatar={getCustomer(r.customerId)?.avatar} sub={`Provider: ${providerName(r.providerId)}`} /> },
    { key: "reason", header: "Reason", render: (r) => <span className="line-clamp-2 max-w-[260px] text-sm text-muted-foreground">{stripHtml(r.reason)}</span> },
    { key: "by", header: "Requested by", value: (r) => r.requestedBy, sortable: true },
    { key: "amount", header: "Amount", align: "right", sortable: true, value: (r) => r.amount, render: (r) => <div className="text-right"><p className="font-semibold">{money(r.amount)}</p>{r.amount < r.originalAmount && <p className="text-xs text-muted-foreground">of {money(r.originalAmount)}</p>}</div> },
    { key: "age", header: "SLA age", sortable: true, value: (r) => ageDays(r.requestedAt), render: (r) => { const a = ageDays(r.requestedAt); const late = r.status === "REQUESTED" && a >= 3; return <span className={late ? "text-sm font-semibold text-rose-600" : "text-sm text-muted-foreground"}>{a === 0 ? "Today" : `${a}d`}{late && " · overdue"}</span>; } },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status === "REQUESTED" ? "PENDING" : r.status} label={label[r.status]} /> },
    { key: "actions", header: "", align: "right", render: (r) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        {r.status === "REQUESTED" && (<><Button size="sm" onClick={() => open(r, "approve")}>Approve</Button><Button size="sm" variant="outline" onClick={() => open(r, "reject")}>Reject</Button></>)}
        {r.status === "APPROVED" && <Button size="sm" variant="outline" onClick={() => { update([r.id], "PROCESSED"); toast.success("Refund marked as processed"); }}>Mark processed</Button>}
      </div>) },
  ];

  const visible = rows.filter((r) => r.status === tab);

  return (
    <AdminPage>
      <PageHeader title="Refunds" description="Review refund requests, approve in full or part, and keep an eye on SLA." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Awaiting decision" value={count("REQUESTED")} icon={Undo2} tone="amber" hint={money(requestedValue)} />
        <StatCard label="Approved" value={count("APPROVED")} icon={CheckCheck} tone="blue" hint="waiting to be processed" />
        <StatCard label="Refunded to customers" value={money(processed)} icon={ShieldCheck} tone="emerald" hint={`${count("PROCESSED")} refunds`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Tabs value={tab} onChange={(v) => { setTab(v as RefundStatus); setSelected([]); }} items={(["REQUESTED", "APPROVED", "REJECTED", "PROCESSED"] as RefundStatus[]).map((s) => ({ value: s, label: label[s], count: count(s) }))} />
          <DataTable key={tab} rows={visible} columns={columns} pageSize={8} searchPlaceholder="Search refund, order, customer…" selectable={tab === "REQUESTED"} onSelectionChange={setSelected}
            searchText={(r) => `${r.id} ${r.orderNumber} ${customerName(r.customerId)} ${stripHtml(r.reason)}`} empty="No refunds in this tab"
            toolbar={tab === "REQUESTED" && selected.length > 0 ? <Button size="sm" onClick={bulkApprove}><CheckCheck className="h-4 w-4" />Approve {selected.length} selected</Button> : undefined} />
        </div>
        <Panel title="Refund policy" description="Current platform rules" className="h-fit">
          <ul className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <li><span className="font-semibold text-foreground">Full refund</span> — cancelled 24h+ before the slot, or provider no-show.</li>
            <li><span className="font-semibold text-foreground">50% refund</span> — cancelled within 24h of the slot.</li>
            <li><span className="font-semibold text-foreground">Partial</span> — quality issues, decided case-by-case by an admin.</li>
            <li><span className="font-semibold text-foreground">SLA</span> — decide within 3 days; processing takes 3–5 business days.</li>
          </ul>
        </Panel>
      </div>

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="rounded-3xl sm:max-w-xl">
          {target && (<>
            <DialogHeader><DialogTitle>{target.mode === "approve" ? "Approve refund" : "Reject refund"} · {target.r.id}</DialogTitle>
              <DialogDescription>{customerName(target.r.customerId)} · {target.r.orderNumber} · {shortDate(target.r.requestedAt)}</DialogDescription></DialogHeader>
            {target.mode === "approve" ? (
              <div className="space-y-2"><label className="text-sm font-semibold">Refund amount (max {money(target.r.originalAmount)})</label>
                <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 rounded-xl text-base" />
                <div className="flex gap-2 pt-1"><Button size="sm" variant="outline" className="rounded-xl" onClick={() => setAmount(String(target.r.originalAmount))}>Full</Button><Button size="sm" variant="outline" className="rounded-xl" onClick={() => setAmount(String(Math.round(target.r.originalAmount * 50) / 100))}>50%</Button></div></div>
            ) : (
              <div className="space-y-2"><label className="text-sm font-semibold">Reason for rejection</label><RichTextEditor value={reason} onChange={setReason} placeholder="Explain to the customer why…" minHeight={150} /></div>
            )}
            <DialogFooter><Button variant="outline" className="h-11 rounded-xl" onClick={() => setTarget(null)}>Cancel</Button><Button className="h-11 rounded-xl px-6" variant={target.mode === "reject" ? "destructive" : "default"} onClick={submit}>{target.mode === "approve" ? "Approve" : "Reject"}</Button></DialogFooter>
          </>)}
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}

export default function RefundsView() {
  return USE_BACKEND_PAYMENTS ? <RefundsLive /> : <RefundsDummy />;
}
