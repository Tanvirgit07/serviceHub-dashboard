"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Send, Timer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, Panel, PageHeader, PersonCell, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { getDispute, type Dispute, type DisputeStatus } from "@/data/disputesData";
import { getCustomer, getOrder, getProvider, getService, TODAY } from "@/data/adminData";
import { PriorityBadge, slaState } from "../../_components/shared";
import { cn } from "@/lib/utils";

type Action = "refund_full" | "refund_partial" | "provider" | "split" | "escalate" | "close";
const ACTIONS: { key: Action; label: string; status: DisputeStatus; desc: string }[] = [
  { key: "refund_full", label: "Refund customer in full", status: "RESOLVED", desc: "Full order amount goes back to the customer." },
  { key: "refund_partial", label: "Partial refund to customer", status: "RESOLVED", desc: "Choose the amount to return." },
  { key: "provider", label: "Side with provider", status: "RESOLVED", desc: "No refund; provider keeps the payment." },
  { key: "split", label: "Split 50 / 50", status: "RESOLVED", desc: "Half refunded, half paid to the provider." },
  { key: "escalate", label: "Escalate to senior admin", status: "ESCALATED", desc: "Hand over for a final decision." },
  { key: "close", label: "Close without action", status: "CLOSED", desc: "Dispute withdrawn or invalid." },
];

export default function DisputeDetail({ id }: { id: string }) {
  const [d, setD] = useState<Dispute>(() => getDispute(id)!);
  const order = getOrder(d.orderId);
  const customer = getCustomer(order?.customerId ?? "");
  const provider = getProvider(order?.providerId ?? "");
  const service = getService(order?.serviceId ?? "");
  const sla = slaState(d);
  const closed = d.status === "RESOLVED" || d.status === "CLOSED";

  const [to, setTo] = useState<"customer" | "provider">("customer");
  const [msg, setMsg] = useState("");
  const [act, setAct] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");

  const send = () => {
    if (!msg.trim()) return;
    setD((x) => ({ ...x, status: x.status === "OPEN" ? "UNDER_REVIEW" : x.status, thread: [...x.thread, { id: `m${Date.now()}`, from: "admin", to, text: msg.trim(), time: `${TODAY} ${new Date().toTimeString().slice(0, 5)}` }] }));
    toast.success(`Message sent to ${to}`); setMsg("");
  };
  const apply = () => {
    const a = ACTIONS.find((x) => x.key === act)!;
    if (!reason.trim()) return toast.error("Add a short reason for the record");
    let label = a.label;
    if (act === "refund_partial") {
      const v = Number(amount);
      if (!v || v <= 0 || v > d.amount) return toast.error(`Amount must be between 0.01 and ${money(d.amount)}`);
      label = `Partial refund of ${money(v)} to customer`;
    }
    setD((x) => ({ ...x, status: a.status, resolution: label, timeline: [...x.timeline, { id: `t${Date.now()}`, label: `${label} — ${reason}`, time: TODAY }] }));
    toast.success(a.status === "ESCALATED" ? "Dispute escalated" : "Dispute updated"); setAct(null); setReason(""); setAmount("");
  };

  return (
    <AdminPage>
      <PageHeader back={{ href: "/disputes", label: "All disputes" }} title={`${d.id} · ${d.type}`} description={`Opened ${shortDate(d.openedAt)} · Order ${order?.number}`}
        actions={<><PriorityBadge priority={d.priority} /><StatusBadge status={d.status} />
          <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", sla.overdue ? "border-rose-500/30 bg-rose-500/10 text-rose-600" : "border-border bg-muted text-muted-foreground")}><Timer className="h-3 w-3" />SLA {sla.label}</span></>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Claim" description={`Amount in dispute: ${money(d.amount)}`}>
            <p className="text-sm leading-relaxed">{d.description}</p>
            <div className="mt-4 flex flex-wrap gap-2">{d.evidence.map((f) => <span key={f} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1.5 text-xs font-medium"><FileText className="h-3.5 w-3.5 text-primary" />{f}</span>)}</div>
            {d.resolution && <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs"><span className="font-semibold text-emerald-700">Resolution: </span>{d.resolution}</div>}
          </Panel>

          <Panel title="Conversation & evidence" description="Messages between all parties">
            <div className="space-y-3">
              {d.thread.map((m) => (
                <div key={m.id} className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm", m.from === "admin" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
                  <p className={cn("mb-1 text-[10px] font-bold uppercase tracking-wide", m.from === "admin" ? "text-primary-foreground/70" : "text-muted-foreground")}>{m.from === "admin" ? `Admin → ${m.to}` : m.from}</p>{m.text}
                  <p className={cn("mt-1 text-[10px]", m.from === "admin" ? "text-primary-foreground/60" : "text-muted-foreground")}>{m.time}</p>
                </div>))}
            </div>
            {!closed && (
              <div className="mt-5 space-y-2 border-t border-border/70 pt-4">
                <Tabs value={to} onChange={(v) => setTo(v as "customer" | "provider")} items={[{ value: "customer", label: "Message customer" }, { value: "provider", label: "Message provider" }]} />
                <div className="flex gap-2"><Textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={`Write to the ${to}…`} className="min-h-[70px]" /><Button onClick={send} className="self-end" aria-label="Send"><Send className="h-4 w-4" /></Button></div>
              </div>)}
          </Panel>

          <Panel title="Internal notes" description="Only visible to admins"><Textarea value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} placeholder="Add private notes about this case…" />
            <Button size="sm" variant="outline" className="mt-3" onClick={() => toast.success("Notes saved")}>Save notes</Button></Panel>
        </div>

        <div className="space-y-6">
          {!closed && (
            <Panel title="Resolve">
              <div className="space-y-2">{ACTIONS.map((a) => <Button key={a.key} variant={a.key === "escalate" || a.key === "close" ? "outline" : "secondary"} className="h-auto w-full justify-start py-2 text-left" onClick={() => { setAct(a.key); setAmount(String(Math.round(d.amount * 50) / 100)); }}><span><span className="block text-xs font-semibold">{a.label}</span><span className="block text-[10px] font-normal text-muted-foreground">{a.desc}</span></span></Button>)}</div>
            </Panel>)}
          <Panel title="Parties">
            <div className="space-y-4">
              <div><p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Customer</p><PersonCell name={customer?.name ?? "—"} sub={customer?.email} avatar={customer?.avatar} /></div>
              <div><p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Provider</p><PersonCell name={provider?.name ?? "—"} sub={provider?.email} avatar={provider?.avatar} /></div>
            </div>
          </Panel>
          <Panel title="Order summary"><DetailList items={[{ label: "Order", value: <Link className="text-primary hover:underline" href={`/orders/${d.orderId}`}>{order?.number}</Link> }, { label: "Service", value: service?.title }, { label: "Total", value: money(order?.amount ?? 0) }, { label: "Payment", value: order?.paymentStatus }, { label: "Scheduled", value: order ? shortDate(order.scheduledAt) : "—" }, { label: "Slot", value: order?.slot }]} /></Panel>
          <Panel title="Timeline"><ol className="space-y-3 border-l border-border pl-4">{d.timeline.map((t) => <li key={t.id} className="relative"><span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-primary" /><p className="text-xs font-semibold">{t.label}</p><p className="text-[11px] text-muted-foreground">{shortDate(t.time)}</p></li>)}</ol></Panel>
        </div>
      </div>

      <Dialog open={!!act} onOpenChange={(o) => !o && setAct(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{ACTIONS.find((a) => a.key === act)?.label}</DialogTitle><DialogDescription>{ACTIONS.find((a) => a.key === act)?.desc}</DialogDescription></DialogHeader>
          {act === "refund_partial" && <div className="space-y-1.5"><label className="text-xs font-semibold">Refund amount (max {money(d.amount)})</label><Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>}
          <div className="space-y-1.5"><label className="text-xs font-semibold">Reason / decision note</label><Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain your decision…" /></div>
          <DialogFooter><Button variant="outline" onClick={() => setAct(null)}>Cancel</Button><Button onClick={apply}>Confirm</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
