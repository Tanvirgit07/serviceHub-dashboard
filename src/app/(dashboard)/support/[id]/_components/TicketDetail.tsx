"use client";

import { useState } from "react";
import Link from "next/link";
import { Send, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RichText from "@/components/admin/RichText";
import { AdminPage, DetailList, Panel, PageHeader, StatusBadge, shortDate } from "@/components/admin/ui";
import { CANNED_REPLIES, getTicket, type Ticket, type TicketPriority, type TicketStatus } from "@/data/supportData";
import { ADMIN_AGENTS } from "@/data/a3Rng";
import { TODAY, getOrder } from "@/data/adminData";
import { PriorityPill } from "../../_components/SupportInbox";
import { cn } from "@/lib/utils";

const selCls = "h-12 w-full rounded-md text-sm";
const toHtml = (text: string) => (text.trim().startsWith("<") ? text : `<p>${text.replace(/\n+/g, "</p><p>")}</p>`);

export default function TicketDetail({ id }: { id: string }) {
  const [t, setT] = useState<Ticket>(() => getTicket(id)!);
  const [reply, setReply] = useState("");
  const [canned, setCanned] = useState("");
  const order = t.orderId ? getOrder(t.orderId) : undefined;

  const patch = (p: Partial<Ticket>, msg: string) => { setT((x) => ({ ...x, ...p, updatedAt: TODAY })); toast.success(msg); };
  const send = () => {
    const trimmed = reply.trim();
    if (!trimmed) return;
    setT((x) => ({ ...x, status: x.status === "OPEN" ? "IN_REVIEW" : x.status, assignee: x.assignee ?? ADMIN_AGENTS[0], updatedAt: TODAY,
      thread: [...x.thread, { id: `tm${Date.now()}`, from: "agent", author: x.assignee ?? ADMIN_AGENTS[0], text: toHtml(trimmed), time: `${TODAY} ${new Date().toTimeString().slice(0, 5)}` }] }));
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
              <div key={m.id} className={cn("max-w-[85%] rounded-md px-5 py-4 text-sm", m.from === "agent" ? "ml-auto rounded-br-lg bg-primary text-primary-foreground" : "rounded-bl-lg bg-muted")}>
                <p className={cn("mb-1.5 text-xs font-bold uppercase tracking-wide", m.from === "agent" ? "text-primary-foreground/70" : "text-muted-foreground")}>{m.author}</p><RichText html={m.text} className="leading-relaxed [&_a]:text-inherit" />
                <p className={cn("mt-2 text-xs", m.from === "agent" ? "text-primary-foreground/60" : "text-muted-foreground")}>{m.time}</p></div>))}</div>
            {t.status !== "CLOSED" ? (
              <div className="mt-5 space-y-2 border-t border-border/70 pt-4">
                <Select value={canned} onValueChange={(v) => { const c = CANNED_REPLIES.find((x) => x.label === v); if (c) setReply(c.text); setCanned(""); }}>
                  <SelectTrigger aria-label="Canned replies" className={selCls}><SelectValue placeholder="Insert a canned reply…" /></SelectTrigger>
                  <SelectContent>{CANNED_REPLIES.map((c) => <SelectItem key={c.label} value={c.label}>{c.label}</SelectItem>)}</SelectContent>
                </Select>
                <Textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply to the requester…" rows={5} className="min-h-[120px] rounded-md text-sm" />
                <div className="flex justify-end pt-1"><Button onClick={send} className="h-11 gap-2 rounded-md px-6"><Send className="h-4 w-4" />Send reply</Button></div>
              </div>) : (
              <div className="mt-5 flex items-center gap-2 border-t border-border/70 pt-4 text-sm text-muted-foreground">Satisfaction:{t.csat ? <span className="inline-flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= (t.csat ?? 0) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />)}</span> : "not rated"}</div>)}
          </Panel>
          <Panel title="Internal notes" description="Only visible to admins"><Textarea value={t.notes} onChange={(e) => setT((x) => ({ ...x, notes: e.target.value }))} placeholder="Private notes…" rows={4} className="min-h-[110px] rounded-md text-sm" /><Button variant="outline" className="mt-4 h-11 rounded-md" onClick={() => toast.success("Notes saved")}>Save notes</Button></Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Manage ticket">
            <div className="space-y-3">
              <div className="space-y-2"><label className="text-sm font-semibold">Assignee</label>
                <Select value={t.assignee ?? "unassigned"} onValueChange={(v) => { const a = v === "unassigned" ? null : v; patch({ assignee: a, status: t.status === "OPEN" && a ? "IN_REVIEW" : t.status }, a ? `Assigned to ${a}` : "Unassigned"); }}>
                  <SelectTrigger aria-label="Assignee" className={selCls}><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="unassigned">Unassigned</SelectItem>{ADMIN_AGENTS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select></div>
              <div className="space-y-2"><label className="text-sm font-semibold">Status</label>
                <Select value={t.status} onValueChange={(v) => patch({ status: v as TicketStatus }, "Status updated")}>
                  <SelectTrigger aria-label="Status" className={selCls}><SelectValue /></SelectTrigger>
                  <SelectContent>{(["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"] as TicketStatus[]).map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</SelectItem>)}</SelectContent>
                </Select></div>
              <div className="space-y-2"><label className="text-sm font-semibold">Priority</label>
                <Select value={t.priority} onValueChange={(v) => patch({ priority: v as TicketPriority }, "Priority updated")}>
                  <SelectTrigger aria-label="Priority" className={selCls}><SelectValue /></SelectTrigger>
                  <SelectContent>{(["LOW", "MEDIUM", "HIGH", "URGENT"] as TicketPriority[]).map((p) => <SelectItem key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</SelectItem>)}</SelectContent>
                </Select></div>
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
