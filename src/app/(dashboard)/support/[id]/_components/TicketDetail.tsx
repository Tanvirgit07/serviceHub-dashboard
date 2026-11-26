"use client";

import { useState } from "react";
import Link from "next/link";
import { Send, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AdminPage, DetailList, Panel, PageHeader, StatusBadge, shortDate } from "@/components/admin/ui";
import { CANNED_REPLIES, getTicket, type Ticket, type TicketPriority, type TicketStatus } from "@/data/supportData";
import { ADMIN_AGENTS } from "@/data/a3Rng";
import { TODAY, getOrder } from "@/data/adminData";
import { PriorityPill } from "../../_components/SupportInbox";
import { cn } from "@/lib/utils";

const sel = "h-9 w-full rounded-md border border-input bg-card px-2 text-xs outline-none focus:ring-2 focus:ring-ring/40";

export default function TicketDetail({ id }: { id: string }) {
  const [t, setT] = useState<Ticket>(() => getTicket(id)!);
  const [reply, setReply] = useState("");
  const order = t.orderId ? getOrder(t.orderId) : undefined;

  const patch = (p: Partial<Ticket>, msg: string) => { setT((x) => ({ ...x, ...p, updatedAt: TODAY })); toast.success(msg); };
  const send = () => {
    if (!reply.trim()) return;
    setT((x) => ({ ...x, status: x.status === "OPEN" ? "IN_REVIEW" : x.status, assignee: x.assignee ?? ADMIN_AGENTS[0], updatedAt: TODAY,
      thread: [...x.thread, { id: `tm${Date.now()}`, from: "agent", author: x.assignee ?? ADMIN_AGENTS[0], text: reply.trim(), time: `${TODAY} ${new Date().toTimeString().slice(0, 5)}` }] }));
    toast.success("Reply sent"); setReply("");
  };

  return (
    <AdminPage>
      <PageHeader back={{ href: "/support", label: "All tickets" }} title={`${t.id} · ${t.subject}`} description={`${t.requesterType} ${t.requesterName} · opened ${shortDate(t.createdAt)}`}
        actions={<><PriorityPill p={t.priority} /><StatusBadge status={t.status} /></>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Conversation">
            <div className="space-y-3">{t.thread.map((m) => (
              <div key={m.id} className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm", m.from === "agent" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
                <p className={cn("mb-1 text-[10px] font-bold uppercase tracking-wide", m.from === "agent" ? "text-primary-foreground/70" : "text-muted-foreground")}>{m.author}</p>{m.text}
                <p className={cn("mt-1 text-[10px]", m.from === "agent" ? "text-primary-foreground/60" : "text-muted-foreground")}>{m.time}</p></div>))}</div>
            {t.status !== "CLOSED" ? (
              <div className="mt-5 space-y-2 border-t border-border/70 pt-4">
                <select className={sel} value="" onChange={(e) => { const c = CANNED_REPLIES.find((x) => x.label === e.target.value); if (c) setReply(c.text); }} aria-label="Canned replies">
                  <option value="">Insert a canned reply…</option>{CANNED_REPLIES.map((c) => <option key={c.label} value={c.label}>{c.label}</option>)}</select>
                <div className="flex gap-2"><Textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply to the requester…" className="min-h-[90px]" /><Button onClick={send} className="self-end" aria-label="Send reply"><Send className="h-4 w-4" /></Button></div>
              </div>) : (
              <div className="mt-5 flex items-center gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">Satisfaction:{t.csat ? <span className="inline-flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= (t.csat ?? 0) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />)}</span> : "not rated"}</div>)}
          </Panel>
          <Panel title="Internal notes" description="Only visible to admins"><Textarea value={t.notes} onChange={(e) => setT({ ...t, notes: e.target.value })} placeholder="Private notes…" /><Button size="sm" variant="outline" className="mt-3" onClick={() => toast.success("Notes saved")}>Save notes</Button></Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Manage ticket">
            <div className="space-y-3">
              <div className="space-y-1.5"><label className="text-xs font-semibold">Assignee</label>
                <select className={sel} value={t.assignee ?? ""} onChange={(e) => patch({ assignee: e.target.value || null, status: t.status === "OPEN" && e.target.value ? "IN_REVIEW" : t.status }, e.target.value ? `Assigned to ${e.target.value}` : "Unassigned")}><option value="">Unassigned</option>{ADMIN_AGENTS.map((a) => <option key={a}>{a}</option>)}</select></div>
              <div className="space-y-1.5"><label className="text-xs font-semibold">Status</label>
                <select className={sel} value={t.status} onChange={(e) => patch({ status: e.target.value as TicketStatus }, "Status updated")}>{(["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"] as TicketStatus[]).map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</option>)}</select></div>
              <div className="space-y-1.5"><label className="text-xs font-semibold">Priority</label>
                <select className={sel} value={t.priority} onChange={(e) => patch({ priority: e.target.value as TicketPriority }, "Priority updated")}>{(["LOW", "MEDIUM", "HIGH", "URGENT"] as TicketPriority[]).map((p) => <option key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</option>)}</select></div>
            </div>
          </Panel>
          <Panel title="Details"><DetailList items={[
            { label: "Requester", value: t.requesterName }, { label: "Type", value: t.requesterType }, { label: "Category", value: t.category },
            { label: "Related order", value: order ? <Link href={`/orders/${order.id}`} className="text-primary hover:underline">{order.number}</Link> : "None" },
            { label: "First response", value: `${t.firstResponseMins} min` }, { label: "Last update", value: shortDate(t.updatedAt) },
          ]} /></Panel>
        </div>
      </div>
    </AdminPage>
  );
}
