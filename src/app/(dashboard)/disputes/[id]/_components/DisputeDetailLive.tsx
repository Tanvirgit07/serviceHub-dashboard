"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Loader2, Scale, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, StatusBadge, money } from "@/components/admin/ui";
import { NoteDialog } from "../../../_finance/parts";
import { PriorityPill } from "../../../support/_components/SupportLive";
import { cn } from "@/lib/utils";
import type { Resolution } from "@/features/support/api";
import { useAdminDispute, useAssignableAdmins, useDisputeActions } from "@/features/support/hooks";

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const selCls = "h-12 w-full rounded-md text-sm";
const UNASSIGNED = "none";
const TARGETS = [["BOTH", "Both sides"], ["CUSTOMER", "Customer only"], ["PROVIDER", "Provider only"], ["NOTE", "Internal note"]] as const;

/** One dispute, backed by the real API. Resolving can refund through the Phase 7 refund service. */
export default function DisputeDetailLive({ id }: { id: string }) {
  const q = useAdminDispute(id);
  const agents = useAssignableAdmins();
  const act = useDisputeActions();
  const [text, setText] = useState("");
  const [to, setTo] = useState<(typeof TARGETS)[number][0]>("BOTH");
  const [escalating, setEscalating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = q.data;

  if (q.isLoading) {
    return (
      <AdminPage>
        <div className="space-y-3">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="h-7 w-72 max-w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted/60" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
              <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-5">
            <div className="rounded-md border border-border/80 bg-card p-6 space-y-4">
              <div className="h-5 w-32 animate-pulse rounded bg-muted" />
              <div className="space-y-2.5">
                <div className="h-3.5 w-full animate-pulse rounded bg-muted/60" />
                <div className="h-3.5 w-11/12 animate-pulse rounded bg-muted/60" />
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted/60" />
              </div>
            </div>

            <div className="rounded-md border border-border/80 bg-card p-6 space-y-5">
              <div className="h-5 w-28 animate-pulse rounded bg-muted" />
              <div className="space-y-4">
                <div className="flex justify-start">
                  <div className="w-3/4 space-y-1.5">
                    <div className="h-16 w-full animate-pulse rounded-md bg-muted/50" />
                    <div className="h-3 w-36 animate-pulse rounded bg-muted/40" />
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="w-2/3 space-y-1.5">
                    <div className="h-14 w-full animate-pulse rounded-md bg-muted/70" />
                    <div className="ml-auto h-3 w-32 animate-pulse rounded bg-muted/40" />
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="w-3/5 space-y-1.5">
                    <div className="h-12 w-full animate-pulse rounded-md bg-muted/50" />
                    <div className="h-3 w-28 animate-pulse rounded bg-muted/40" />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-border/80 bg-card p-6 space-y-4">
              <div className="h-5 w-36 animate-pulse rounded bg-muted" />
              <div className="h-12 w-full animate-pulse rounded-md bg-muted/50" />
              <div className="h-32 w-full animate-pulse rounded-md bg-muted/50" />
              <div className="flex justify-end">
                <div className="h-11 w-28 animate-pulse rounded-md bg-muted" />
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-md border border-border/80 bg-card p-6 space-y-4">
              <div className="h-5 w-20 animate-pulse rounded bg-muted" />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="h-3 w-14 animate-pulse rounded bg-muted/60" />
                  <div className="h-12 w-full animate-pulse rounded-md bg-muted/50" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-3 w-16 animate-pulse rounded bg-muted/60" />
                  <div className="h-12 w-full animate-pulse rounded-md bg-muted/50" />
                </div>
                <div className="flex gap-2 pt-1">
                  <div className="h-11 flex-1 animate-pulse rounded-md bg-muted/60" />
                  <div className="h-11 flex-1 animate-pulse rounded-md bg-muted" />
                </div>
              </div>
            </div>

            <div className="rounded-md border border-border/80 bg-card p-6 space-y-4">
              <div className="h-5 w-16 animate-pulse rounded bg-muted" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-start justify-between gap-4">
                    <div className="h-3.5 w-20 animate-pulse rounded bg-muted/60" />
                    <div className="h-3.5 w-32 animate-pulse rounded bg-muted" />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-md border border-border/80 bg-card p-6 space-y-3">
              <div className="h-5 w-24 animate-pulse rounded bg-muted" />
              <div className="h-9 w-full animate-pulse rounded-md bg-muted/50" />
              <div className="h-9 w-full animate-pulse rounded-md bg-muted/50" />
            </div>

            <div className="rounded-md border border-border/80 bg-card p-6 space-y-4">
              <div className="h-5 w-20 animate-pulse rounded bg-muted" />
              <div className="space-y-3 border-l border-border pl-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="h-3.5 w-36 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-28 animate-pulse rounded bg-muted/60" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </AdminPage>
    );
  }
  if (q.isError || !d) {
    const notFound = (q.error as { status?: number } | null)?.status === 404;
    return <AdminPage><PageHeader back={{ href: "/disputes", label: "All disputes" }} title={notFound ? "Dispute not found" : "Couldn't load this dispute"} /><EmptyState icon={Scale} title={notFound ? "No dispute with this id" : "Something went wrong"} description={(q.error as Error | null)?.message} /></AdminPage>;
  }

  const resolved = d.status === "RESOLVED";
  const send = () => {
    if (isRichTextEmpty(text)) return toast.error("Write something first");
    act.message.mutate({ id: d.id, body: text, to: to === "CUSTOMER" || to === "PROVIDER" ? to : undefined, internal: to === "NOTE" }, { onSuccess: () => { setText(""); toast.success(to === "NOTE" ? "Internal note added" : "Message sent"); } });
  };

  return (
    <AdminPage>
      <PageHeader back={{ href: "/disputes", label: "All disputes" }} title={`${d.number} · ${d.reasonLabel}`} description={`Order ${d.order.number} · ${d.order.service} · opened ${when(d.createdAt)}`}
        actions={<><PriorityPill p={d.priority} /><StatusBadge status={d.status} /></>} />

      {resolved && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-5">
          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Resolved: {d.resolution === "DISMISS" ? "no refund" : d.resolution === "REFUND" ? "full refund" : "partial refund"}{d.resolutionAmount ? ` · ${money(d.resolutionAmount)}` : ""}{d.refund ? ` · ${d.refund.number} (${d.refund.status.toLowerCase()})` : ""}</p>
          {d.resolutionNote && <RichText html={d.resolutionNote} className="mt-2 text-sm" />}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <Panel title="What happened"><RichText html={d.description} className="text-sm" /></Panel>
          <Panel title="Conversation">
            <div className="space-y-4">
              {d.messages.map((m) => {
                const staff = m.authorRole === "ADMIN";
                return (
                  <div key={m.id} className={cn("flex", staff ? "justify-end" : "justify-start")}>
                    <div className="max-w-[88%]">
                      <div className={cn("rounded-md px-4 py-3 text-sm", m.isInternal ? "rounded-br-sm border border-dashed border-amber-500/50 bg-amber-500/10" : staff ? "rounded-br-sm bg-primary/10" : "rounded-bl-sm border border-border bg-muted/40")}>
                        {m.isInternal && <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">Internal note</p>}
                        {staff && !m.isInternal && <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-primary">To {m.toRole ? m.toRole.toLowerCase() : "both sides"}</p>}
                        <RichText html={m.body} />
                      </div>
                      <p className={cn("mt-1 text-[11px] text-muted-foreground", staff && "text-right")}>{m.authorName} · {staff ? "staff" : m.authorRole.toLowerCase()} · {when(m.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          {!resolved && (
            <Panel title="Write to the parties">
              <div className="space-y-4">
                <Select value={to} onValueChange={(v) => setTo(v as typeof to)}><SelectTrigger aria-label="Audience" className={selCls}><SelectValue /></SelectTrigger><SelectContent>{TARGETS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select>
                <RichTextEditor value={text} onChange={setText} placeholder={to === "NOTE" ? "Only staff can read this…" : "Write your message…"} minHeight={120} />
                <div className="flex justify-end"><Button className="h-11 gap-2 rounded-md px-6" disabled={act.message.isPending} onClick={send}>{act.message.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{to === "NOTE" ? "Add note" : "Send"}</Button></div>
              </div>
            </Panel>
          )}
        </div>

        <div className="space-y-5">
          {!resolved && (
            <Panel title="Decision">
              <div className="space-y-3">
                <div className="space-y-1.5"><label className="text-xs font-semibold">Priority</label>
                  <Select value={d.priority} onValueChange={(v) => act.priority.mutate({ id: d.id, priority: v as never })} disabled={act.priority.isPending}><SelectTrigger aria-label="Priority" className={selCls}><SelectValue /></SelectTrigger><SelectContent>{["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <SelectItem key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold">Assignee</label>
                  <Select value={d.assignee?.id ?? UNASSIGNED} onValueChange={(v) => act.assign.mutate({ id: d.id, assigneeId: v === UNASSIGNED ? null : v })} disabled={act.assign.isPending}><SelectTrigger aria-label="Assignee" className={selCls}><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value={UNASSIGNED}>Unassigned</SelectItem>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}{d.assignee && !agents.some((a) => a.id === d.assignee!.id) && <SelectItem value={d.assignee.id}>{d.assignee.name}</SelectItem>}</SelectContent></Select></div>
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" className="h-11 flex-1 rounded-md" disabled={d.status === "ESCALATED"} onClick={() => { setError(null); setEscalating(true); }}>Escalate</Button>
                  <Button className="h-11 flex-1 rounded-md" onClick={() => { setError(null); setResolving(true); }}>Resolve…</Button>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">Resolving needs the “Disputes → approve” permission. A refund goes through the refund service and the ledger.</p>
              </div>
            </Panel>
          )}
          <Panel title="Details">
            <DetailList items={[
              { label: "Customer", value: <span>{d.customer.name}<br /><span className="text-xs text-muted-foreground">{d.customer.email}</span></span> },
              { label: "Provider", value: <span>{d.provider.name}<br /><span className="text-xs text-muted-foreground">{d.provider.email}</span></span> },
              { label: "Raised by", value: d.raisedByRole.toLowerCase() },
              { label: "Order", value: <Link href="/orders" className="font-medium text-primary hover:underline">{d.order.number} · {money(d.order.total)} · {d.orderPaymentStatus.toLowerCase()}</Link> },
              { label: "Decision due", value: <span className={d.overdue ? "font-semibold text-rose-600" : ""}>{when(d.slaDueAt)}{d.overdue ? " · overdue" : ""}</span> },
            ]} />
          </Panel>
          <Panel title={`Evidence (${d.evidence.length})`}>
            {d.evidence.length === 0 ? <p className="text-sm text-muted-foreground">Nothing attached yet.</p> : (
              <ul className="space-y-1.5">{d.evidence.map((e) => <li key={e.id}><a href={e.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted"><FileText className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 truncate">{e.fileName}</span><span className="text-xs text-muted-foreground">{e.uploaderRole.toLowerCase()}</span></a></li>)}</ul>
            )}
          </Panel>
          <Panel title="Timeline">
            <ol className="space-y-3 border-l border-border pl-4">{d.timeline.map((t) => <li key={t.id} className="relative text-sm"><span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-primary" /><p className="font-medium">{t.label}</p><p className="text-xs text-muted-foreground">{t.actorName} · {when(t.createdAt)}</p></li>)}</ol>
          </Panel>
        </div>
      </div>

      {escalating && <NoteDialog title="Escalate this dispute" description="It moves to senior review and its priority is raised to at least High." fieldLabel="Why is it being escalated?" confirmLabel="Escalate" required pending={act.escalate.isPending} error={error} onCancel={() => setEscalating(false)}
        onConfirm={(note) => act.escalate.mutate({ id: d.id, note: note ?? "" }, { onSuccess: () => setEscalating(false), onError: (e) => setError(e.message) })} />}
      {resolving && <ResolveDialog dispute={d} pending={act.resolve.isPending} error={error} onCancel={() => setResolving(false)}
        onConfirm={(v) => act.resolve.mutate({ id: d.id, ...v }, { onSuccess: () => setResolving(false), onError: (e) => setError(e.message) })} />}
    </AdminPage>
  );
}

function ResolveDialog({ dispute, pending, error, onCancel, onConfirm }: { dispute: { number: string; order: { total: number }; orderPaymentStatus: string }; pending: boolean; error: string | null; onCancel: () => void; onConfirm: (v: { resolution: Resolution; amount?: number; note: string }) => void }) {
  const [resolution, setResolution] = useState<Resolution>("DISMISS");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const paid = ["PAID", "REFUNDED"].includes(dispute.orderPaymentStatus);
  const submit = () => {
    if (isRichTextEmpty(note)) return toast.error("Explain the decision — both sides will read it");
    if (resolution === "PARTIAL_REFUND" && !(Number(amount) > 0)) return toast.error("Enter the refund amount");
    onConfirm({ resolution, amount: resolution === "PARTIAL_REFUND" ? Number(amount) : undefined, note });
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onCancel()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-md sm:max-w-lg">
        <DialogHeader><DialogTitle>Resolve {dispute.number}</DialogTitle><DialogDescription>Both the customer and the provider will see your decision and note.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <Select value={resolution} onValueChange={(v) => setResolution(v as Resolution)}><SelectTrigger aria-label="Decision" className={selCls}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="DISMISS">Dismiss — no refund</SelectItem><SelectItem value="PARTIAL_REFUND">Partial refund</SelectItem><SelectItem value="REFUND">Full refund (everything still refundable)</SelectItem></SelectContent></Select>
          {resolution === "PARTIAL_REFUND" && <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`Amount (order total ${dispute.order.total.toFixed(2)})`} aria-label="Refund amount" className="h-12 rounded-md" />}
          {resolution !== "DISMISS" && !paid && <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">This order has no paid online payment, so a refund can&apos;t be issued here. Dismiss the dispute or settle it directly.</p>}
          <RichTextEditor value={note} onChange={setNote} placeholder="Decision note…" minHeight={120} />
          {error && <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
        </div>
        <DialogFooter className="gap-2 sm:gap-0"><Button variant="outline" className="h-11 rounded-md" disabled={pending} onClick={onCancel}>Cancel</Button><Button className="h-11 gap-2 rounded-md px-6" disabled={pending} onClick={submit}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Resolve dispute</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
