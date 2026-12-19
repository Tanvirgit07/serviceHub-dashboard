"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Calendar, CreditCard, Clock, History, Loader2, Lock, MapPin, Mail, NotebookPen, Package, Phone, ReceiptText, RefreshCw, Repeat, ShoppingBag, Store, Truck, UserCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, EmptyState, PageHeader, PersonCell, StatusBadge, money } from "@/components/admin/ui";
import { ApiError } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import { SectionTitle } from "../../../_market/parts";
import { CANCELLABLE, METHOD_LABEL, addressLabel, dateTime, dayLabel, label } from "@/features/orders/adapter";
import { useAddOrderNote, useAdminOrder, useCancelOrder } from "@/features/orders/hooks";

const card = "overflow-hidden rounded-md border border-border/70 bg-card";
const head = "border-b border-border/60 bg-muted/30 px-6 py-4";

function CancelDialog({ number, pending, onCancel, onConfirm }: { number: string; pending: boolean; onCancel: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  const submit = () => {
    const r = reason.trim();
    if (r.length < 3) return toast.error("Write a reason (at least 3 characters)");
    onConfirm(r);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onCancel()}>
      <DialogContent className="rounded-md sm:max-w-lg">
        <DialogHeader><DialogTitle>Force-cancel {number}?</DialogTitle><DialogDescription>Both the customer and the provider are notified with this reason.</DialogDescription></DialogHeader>
        <div className="space-y-2">
          <label htmlFor="cancel-reason" className="text-sm font-semibold">Reason</label>
          <Textarea id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={5} placeholder="Why is this order being cancelled?" />
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" className="h-11 rounded-md" disabled={pending} onClick={onCancel}>Keep order</Button>
          <Button variant="destructive" className="h-11 gap-2 rounded-md px-6" disabled={pending} onClick={submit}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Cancel order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ k, v, bold, muted }: { k: string; v: string; bold?: boolean; muted?: boolean }) {
  return <div className="flex items-center justify-between"><dt className={cn("text-muted-foreground", bold && "font-semibold text-foreground")}>{k}</dt><dd className={cn(bold && "font-bold", muted && "text-muted-foreground")}>{v}</dd></div>;
}

/** Order details backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_ORDERS=true). */
export default function OrderDetailLive({ id }: { id: string }) {
  const q = useAdminOrder(id);
  const cancel = useCancelOrder();
  const addNote = useAddOrderNote();
  const [dialog, setDialog] = useState(false);
  const [note, setNote] = useState("");

  const back = { href: "/orders", label: "Back to orders" };
  if (q.isLoading) {
    return (
      <AdminPage>
        <PageHeader title="Order" back={back} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="h-56 animate-pulse rounded-md border border-border/80 bg-card" />
            <div className="h-64 animate-pulse rounded-md border border-border/80 bg-card" />
          </div>
          <div className="space-y-6">
            <div className="h-44 animate-pulse rounded-md border border-border/80 bg-card" />
            <div className="h-44 animate-pulse rounded-md border border-border/80 bg-card" />
          </div>
        </div>
      </AdminPage>
    );
  }
  if (q.isError || !q.data) {
    const missing = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 400);
    const denied = q.error instanceof ApiError && q.error.status === 403;
    return (
      <AdminPage><PageHeader title={missing ? "Order not found" : denied ? "No access" : "Could not load order"} back={back} />
        <EmptyState icon={missing ? ShoppingBag : Ban} title={missing ? "This order does not exist" : denied ? "You do not have permission to view orders" : "Something went wrong"} description={missing || denied ? undefined : q.error instanceof Error ? q.error.message : "Please try again."} />
        {!missing && !denied && <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>}
      </AdminPage>
    );
  }

  const o = q.data;
  const canCancel = CANCELLABLE.includes(o.status);
  const noteOk = note.trim().length >= 3;
  const submitNote = () => { if (!noteOk) return toast.error("Write a note (at least 3 characters)"); addNote.mutate({ id: o.id, note: note.trim() }, { onSuccess: () => setNote("") }); };

  return (
    <AdminPage>
      <PageHeader title={o.number} back={back} description={`Placed ${dateTime(o.createdAt)}`}
        actions={canCancel ? <Button variant="destructive" className="h-11 gap-2 rounded-md px-5 font-semibold" onClick={() => setDialog(true)}><Ban className="h-4 w-4" />Force cancel</Button> : undefined} />

      <section className={card}>
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-5">
            {o.service.image
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={o.service.image} alt="" className="h-20 w-20 shrink-0 rounded-md object-cover sm:h-24 sm:w-24" />
              : <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground sm:h-24 sm:w-24"><Package className="h-7 w-7" /></span>}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={o.status} /><StatusBadge status={o.paymentStatus} label={`Payment ${o.paymentStatus.toLowerCase()}`} />
                {o.paymentMethod && <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold"><CreditCard className="h-3.5 w-3.5" />{METHOD_LABEL[o.paymentMethod]}</span>}
                {o.lateCancellation && <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400">Late cancellation</span>}
              </div>
              <p className="mt-2 truncate text-xl font-extrabold tracking-tight">{o.service.title}</p>
              <Link href={`/services/${o.service.id}`} className="text-sm font-medium text-primary hover:underline">View service</Link>
              {o.service.category && <span className="ml-3 text-sm text-muted-foreground">{o.service.category.name}</span>}
            </div>
          </div>
          <div className="rounded-md bg-muted/40 p-4 lg:w-48"><p className="text-xs text-muted-foreground">Order total</p><p className="mt-1 text-2xl font-extrabold">{money(o.total)}</p></div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className={card}>
            <div className={head}><SectionTitle icon={Truck} title="Service & schedule" /></div>
            <div className="p-6">
              <DetailList items={[
                { label: "Scheduled date", value: <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-primary" />{dayLabel(o.date)}</span> },
                { label: "Time slot", value: <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary" />{o.slot ?? "—"}{o.durationMinutes ? ` (${o.durationMinutes} min)` : ""}</span> },
                { label: "Service address", value: <span className="inline-flex items-start gap-1.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{addressLabel(o.address)}</span> },
                { label: "Assigned team", value: (o.assignedTeam?.length ? o.assignedTeam : o.assignedStaff ? [{ ...o.assignedStaff, isLead: true }] : []).length > 0
                  ? (o.assignedTeam?.length ? o.assignedTeam : [{ ...o.assignedStaff!, isLead: true }])
                      .map((m) => `${m.name}${m.isLead && (o.assignedTeam?.length ?? 0) > 1 ? " (Lead)" : ""}${m.role ? ` · ${m.role.replace(/_/g, " ")}` : ""}`)
                      .join(", ")
                  : "Not assigned" },
                { label: "Customer notes", value: <span className="whitespace-pre-wrap">{o.notes || "None"}</span> },
                { label: "Started", value: o.startedAt ? dateTime(o.startedAt) : "—" },
                { label: "Completed", value: o.completedAt ? dateTime(o.completedAt) : "—" },
              ]} />
            </div>
          </section>

          {o.staffPayouts && o.staffPayouts.length > 0 && (
            <section className={card}>
              <div className={head}>
                <SectionTitle icon={UserCheck} title={`Staff payout breakdown (${o.service.staffCommissionPercent ?? 40}% pool)`} />
              </div>
              <div className="divide-y p-6">
                {o.staffPayouts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-sm">
                    <div>
                      <p className="font-semibold">{p.staffName}</p>
                      <p className="text-xs text-muted-foreground">{p.staffRole.replace(/_/g, " ")}{p.note ? ` · ${p.note}` : ""}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold tabular-nums">{money(p.amount)}</span>
                      <span className={p.status === "PAID"
                        ? "rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700"
                        : "rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700"}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(o.status === "CANCELLED" || o.cancelledAt) && (
            <section className="overflow-hidden rounded-md border border-rose-500/30 bg-rose-500/5">
              <div className="border-b border-rose-500/20 px-6 py-4"><SectionTitle icon={Ban} title="Cancellation" /></div>
              <div className="p-6">
                <DetailList items={[
                  { label: "Cancelled by", value: o.cancelledBy ? label(o.cancelledBy) : "—" },
                  { label: "Cancelled at", value: o.cancelledAt ? dateTime(o.cancelledAt) : "—" },
                  { label: "Late cancellation", value: o.lateCancellation ? "Yes, inside the cancellation window" : "No" },
                  { label: "Reason", value: <span className="whitespace-pre-wrap">{o.cancelReason || "—"}</span> },
                ]} />
              </div>
            </section>
          )}

          {(o.reschedules.length > 0) && (
            <section className={card}>
              <div className={head}><SectionTitle icon={Repeat} title="Reschedule history" description="A reschedule always needs provider approval" /></div>
              <ul className="space-y-3 p-6">
                {o.reschedules.map((r) => (
                  <li key={r.id} className="rounded-md bg-muted/50 px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{dateTime(r.newScheduledAt)}{r.newSlot ? ` · ${r.newSlot}` : ""}</span><StatusBadge status={r.status} /></div>
                    {r.note && <p className="mt-1 whitespace-pre-wrap text-muted-foreground">Request: {r.note}</p>}
                    {r.decisionNote && <p className="mt-1 whitespace-pre-wrap text-muted-foreground">Decision: {r.decisionNote}</p>}
                    <p className="mt-1.5 text-xs text-muted-foreground">Requested {dateTime(r.createdAt)}{r.decidedAt ? ` · decided ${dateTime(r.decidedAt)}` : ""}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={card}>
            <div className={head}><SectionTitle icon={NotebookPen} title="Internal note" description="Visible to admins only" /></div>
            <div className="space-y-4 p-6">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={4} aria-label="Internal note" placeholder="Add an internal note about this order…" />
              <Button className="h-11 gap-2 rounded-md px-5 font-semibold" disabled={!noteOk || addNote.isPending} onClick={submitNote}>
                {addNote.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <NotebookPen className="h-4 w-4" />}Add note
              </Button>
            </div>
          </section>

          <section className={card}>
            <div className={head}><SectionTitle icon={History} title="Activity log" /></div>
            {o.events.length === 0 ? <p className="p-6 text-sm text-muted-foreground">No activity yet.</p> : (
              <ul className="relative m-6 space-y-5 border-l border-border pl-6">
                {o.events.map((e) => (
                  <li key={e.id} className="relative">
                    <span className={cn("absolute -left-[31px] top-1.5 h-3 w-3 rounded-full ring-4 ring-card", e.internal ? "bg-amber-500" : "bg-primary")} />
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{e.title ?? label(e.type)}
                      {e.internal && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400"><Lock className="h-3 w-3" />Internal</span>}</p>
                    {e.note && <p className="mt-1 whitespace-pre-wrap rounded-md bg-muted/50 px-3 py-2 text-sm text-muted-foreground">{e.note}</p>}
                    <p className="mt-0.5 text-xs text-muted-foreground">{dateTime(e.createdAt)} · {e.actor ? `${e.actor.name} (${label(e.actor.role)})` : "System"}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className={card}>
            <div className={head}><SectionTitle icon={UserRound} title="Customer" /></div>
            <div className="space-y-4 p-6"><PersonCell name={o.customer.name} sub={o.customer.email} />
              {o.customer.phone && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Phone className="h-4 w-4" />{o.customer.phone}</p>}
              <Button asChild variant="outline" className="h-11 w-full rounded-md font-semibold"><Link href={`/customers/${o.customer.id}`}>View customer</Link></Button></div>
          </section>
          <section className={card}>
            <div className={head}><SectionTitle icon={Store} title="Provider" /></div>
            <div className="space-y-4 p-6"><PersonCell name={o.provider.name} sub={o.provider.city ?? undefined} avatar={o.provider.logoUrl ?? undefined} />
              {o.provider.phone && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Mail className="h-4 w-4" />{o.provider.phone}</p>}
              <Button asChild variant="outline" className="h-11 w-full rounded-md font-semibold"><Link href={`/providers/${o.provider.id}`}>View provider</Link></Button></div>
          </section>
          <section className={card}>
            <div className={head}><SectionTitle icon={ReceiptText} title="Price breakdown" /></div>
            <dl className="space-y-3 p-6 text-sm">
              <Row k="Service amount" v={money(o.amount)} />
              <Row k="Platform fee" v={money(o.platformFee)} />
              <Row k="Tax" v={money(o.tax)} />
              <Row k="Travel fee" v={money(o.travelFee)} />
              <div className="border-t border-border/70 pt-3"><Row k="Total" v={money(o.total)} bold /></div>
            </dl>
          </section>
        </div>
      </div>

      {dialog && <CancelDialog number={o.number} pending={cancel.isPending} onCancel={() => setDialog(false)}
        onConfirm={(reason) => cancel.mutate({ id: o.id, reason }, { onSuccess: () => setDialog(false) })} />}
    </AdminPage>
  );
}
