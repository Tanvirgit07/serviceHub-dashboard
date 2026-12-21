"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Paperclip, Send, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RichText from "@/components/admin/RichText";
import { stripHtml } from "@/lib/richText";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, StatusBadge } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { PriorityPill } from "../../_components/SupportLive";
import { useAdminTicket, useAssignableAdmins, useCannedReplies, useTicketActions } from "@/features/support/hooks";
import { markTicketSeen } from "@/features/support/seenTickets";
import { timeAgo } from "@/features/notifications/meta";

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const selCls = "h-12 w-full rounded-md text-sm";
const UNASSIGNED = "none";

/** One ticket, backed by the real API: thread (with internal notes), reply / note / resolve, assignment, priority, status. */
export default function TicketDetailLive({ id }: { id: string }) {
  const q = useAdminTicket(id);
  const canned = useCannedReplies();
  const agents = useAssignableAdmins();
  const act = useTicketActions();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const t = q.data;

  useEffect(() => {
    if (t?.id && t.lastMessageAt) markTicketSeen(t.id, t.lastMessageAt);
  }, [t?.id, t?.lastMessageAt]);

  if (q.isLoading) {
    return (
      <AdminPage>
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="h-48 animate-pulse rounded-md border border-border/80 bg-card" />
            <div className="h-64 animate-pulse rounded-md border border-border/80 bg-card" />
          </div>
          <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card" />
        </div>
      </AdminPage>
    );
  }
  if (q.isError || !t) {
    const notFound = (q.error as { status?: number } | null)?.status === 404;
    return <AdminPage><PageHeader back={{ href: "/support", label: "All tickets" }} title={notFound ? "Ticket not found" : "Couldn't load this ticket"} /><EmptyState icon={Send} title={notFound ? "No ticket with this number" : "Something went wrong"} description={(q.error as Error | null)?.message} /></AdminPage>;
  }

  const closed = t.status === "CLOSED";
  const send = (status?: "RESOLVED") => {
    const trimmed = text.trim();
    if (!trimmed) return toast.error("Write something first");
    act.reply.mutate({ id: t.id, body: trimmed, internal: mode === "note", status }, { onSuccess: () => { setText(""); toast.success(mode === "note" ? "Internal note added" : status ? "Reply sent and ticket resolved" : "Reply sent"); } });
  };

  return (
    <AdminPage>
      <PageHeader back={{ href: "/support", label: "All tickets" }} title={`${t.number} · ${t.subject}`} description={`${t.requesterRole === "CUSTOMER" ? "Customer" : "Provider"} ${t.requester.name} · opened ${when(t.createdAt)}`}
        actions={<><PriorityPill p={t.priority} /><StatusBadge status={t.status} /></>} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <Panel title="Conversation">
            <div className="space-y-4">
              {t.messages.map((m) => {
                const staff = m.authorRole === "ADMIN";
                return (
                  <div key={m.id} className={cn("flex", staff ? "justify-end" : "justify-start")}>
                    <div className="max-w-[88%]">
                      <div className={cn("rounded-md px-4 py-3 text-sm", m.isInternal ? "rounded-br-sm border border-dashed border-amber-500/50 bg-amber-500/10" : staff ? "rounded-br-sm bg-primary/10" : "rounded-bl-sm border border-border bg-muted/40")}>
                        {m.isInternal && <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">Internal note — the requester can&apos;t see this</p>}
                        <RichText html={m.body} />
                        {m.attachments.length > 0 && <ul className="mt-2 flex flex-wrap gap-2">{m.attachments.map((a) => <li key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium hover:bg-muted"><Paperclip className="h-3 w-3" />{a.name}</a></li>)}</ul>}
                      </div>
                      <p className={cn("mt-1 text-[11px] text-muted-foreground", staff && "text-right")}>{m.authorName} · {when(m.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          {closed ? <p className="rounded-md border border-border bg-muted/30 p-5 text-center text-sm text-muted-foreground">This ticket is closed{t.csat ? ` · the requester rated the help ${t.csat}/5` : ""}. Reopen it from the status menu to reply.</p> : (
            <Panel title={mode === "note" ? "Add an internal note" : "Reply to the requester"} action={
              <div className="flex gap-1 rounded-md bg-muted p-1 text-xs font-semibold">
                {(["reply", "note"] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-lg px-3 py-1.5 transition-all", mode === m ? "bg-background shadow-sm" : "text-muted-foreground")}>{m === "reply" ? "Public reply" : "Internal note"}</button>)}
              </div>}>
              <div className="space-y-4">
                {mode === "reply" && (canned.data?.length ?? 0) > 0 && (
                  <Select value="" onValueChange={(v) => { const c = canned.data?.find((x) => x.id === v); if (c) { const plain = stripHtml(c.body); setText((p) => (p.trim() ? `${p}\n${plain}` : plain)); } }}>
                    <SelectTrigger aria-label="Canned replies" className={selCls}><SelectValue placeholder="Insert a canned reply…" /></SelectTrigger>
                    <SelectContent>{canned.data!.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent>
                  </Select>
                )}
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={mode === "note" ? "Only staff can read this…" : "Write your reply…"}
                  rows={5}
                  className="min-h-[120px] rounded-md text-sm"
                />
                <div className="flex flex-wrap justify-end gap-2">
                  {mode === "reply" && <Button variant="outline" className="h-11 rounded-md" disabled={act.reply.isPending} onClick={() => send("RESOLVED")}>Send &amp; resolve</Button>}
                  <Button className="h-11 gap-2 rounded-md px-6" disabled={act.reply.isPending} onClick={() => send()}>{act.reply.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{mode === "note" ? "Add note" : "Send reply"}</Button>
                </div>
              </div>
            </Panel>
          )}
        </div>

        <div className="space-y-5">
          <Panel title="Ticket">
            <div className="space-y-4">
              <div className="space-y-1.5"><label className="text-xs font-semibold">Status</label>
                <Select value={t.status} onValueChange={(v) => act.status.mutate({ id: t.id, status: v as never })} disabled={act.status.isPending}><SelectTrigger aria-label="Status" className={selCls}><SelectValue /></SelectTrigger>
                  <SelectContent>{["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"].map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><label className="text-xs font-semibold">Priority</label>
                <Select value={t.priority} onValueChange={(v) => act.priority.mutate({ id: t.id, priority: v as never })} disabled={act.priority.isPending}><SelectTrigger aria-label="Priority" className={selCls}><SelectValue /></SelectTrigger>
                  <SelectContent>{["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <SelectItem key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><label className="text-xs font-semibold">Assignee</label>
                <Select value={t.assignee?.id ?? UNASSIGNED} onValueChange={(v) => act.assign.mutate({ id: t.id, assigneeId: v === UNASSIGNED ? null : v })} disabled={act.assign.isPending}><SelectTrigger aria-label="Assignee" className={selCls}><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value={UNASSIGNED}>Unassigned</SelectItem>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}{t.assignee && !agents.some((a) => a.id === t.assignee!.id) && <SelectItem value={t.assignee.id}>{t.assignee.name}</SelectItem>}</SelectContent></Select></div>
            </div>
          </Panel>
          <Panel title="Details">
            <DetailList items={[
              { label: "Requester", value: <span>{t.requester.name}<br /><span className="text-xs text-muted-foreground">{t.requester.email}</span></span> },
              { label: "Category", value: t.category },
              { label: "First reply due", value: <span className={t.overdue ? "font-semibold text-rose-600" : ""}>{when(t.slaDueAt)}{t.overdue ? " · overdue" : ""}</span> },
              { label: "First response", value: t.firstResponseAt ? `${t.firstResponseMins} min` : "Not yet" },
              { label: "Last activity", value: timeAgo(t.lastMessageAt) },
              ...(t.csat ? [{ label: "Rating", value: <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{t.csat}/5</span> }] : []),
              ...(t.orderDetails ? [{ label: "Order", value: <Link href="/orders" className="font-medium text-primary hover:underline">{t.orderDetails.number} · {t.orderDetails.service} · {t.orderDetails.total.toFixed(2)}</Link> }] : []),
            ]} />
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
