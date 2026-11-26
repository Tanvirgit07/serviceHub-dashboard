"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Calendar, Check, CheckCircle2, Circle, Clock, MapPin, Mail, NotebookPen, Phone, ReceiptText, RotateCcw, Scale, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";
import { getOrder, getCustomer, getProvider, getService, TODAY, daysAgo, type OrderStatus, type PaymentStatus } from "@/data/adminData";

const PLATFORM_FEE = 5; // flat customer service fee included in every order amount
type Action = "cancel" | "complete" | "refund";
interface Log { id: string; text: string; date: string; by: string }

const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export default function OrderDetail({ id }: { id: string }) {
  const order = getOrder(id);
  const [status, setStatus] = useState<OrderStatus | null>(order?.status ?? null);
  const [payment, setPayment] = useState<PaymentStatus | null>(order?.paymentStatus ?? null);
  const [dialog, setDialog] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState<{ id: string; text: string; date: string }[]>([]);
  const [log, setLog] = useState<Log[]>(() => order ? [
    { id: "l1", text: "Order placed by customer", date: order.createdAt, by: "Customer" },
    { id: "l2", text: `Payment ${order.paymentStatus.toLowerCase()} via ${order.method}`, date: order.createdAt, by: "System" },
  ] : []);

  if (!order || !status || !payment) {
    return <AdminPage><PageHeader title="Order not found" back={{ href: "/orders", label: "Back to orders" }} /><EmptyState icon={ShoppingBag} title="This order does not exist" /></AdminPage>;
  }

  const customer = getCustomer(order.customerId);
  const provider = getProvider(order.providerId);
  const service = getService(order.serviceId);
  const servicePrice = order.amount - PLATFORM_FEE;
  const payout = servicePrice - order.commission;
  const platformRevenue = order.commission + PLATFORM_FEE;

  const steps = [
    { key: "placed", title: "Order placed", date: order.createdAt },
    { key: "accepted", title: "Accepted by provider", date: addDays(order.createdAt, 1) },
    { key: "progress", title: "Service in progress", date: order.scheduledAt },
    status === "CANCELLED" ? { key: "end", title: "Cancelled", date: order.scheduledAt } : { key: "end", title: "Completed", date: order.scheduledAt },
  ];
  const reached = status === "PENDING" ? 0 : status === "CONFIRMED" ? 1 : status === "IN_PROGRESS" ? 2 : 3;

  const push = (text: string) => setLog((l) => [...l, { id: `l-${Date.now()}`, text, date: TODAY, by: "You (Admin)" }]);
  const run = (a: Action, reason: string) => {
    if (a === "cancel") { setStatus("CANCELLED"); push(`Order force-cancelled${reason ? `: ${reason}` : ""}`); toast.success("Order cancelled"); }
    if (a === "complete") { setStatus("COMPLETED"); push("Marked as completed by admin"); toast.success("Order marked as completed"); }
    if (a === "refund") { setPayment("REFUNDED"); push(`Refund of ${money(order.amount)} issued${reason ? `: ${reason}` : ""}`); toast.success(`${money(order.amount)} refunded to customer`); }
  };
  const dlg: Record<Action, { title: string; description: string; label: string; destructive?: boolean; reason?: boolean }> = {
    cancel: { title: "Force-cancel this order?", description: "Both customer and provider are notified.", label: "Cancel order", destructive: true, reason: true },
    complete: { title: "Mark as completed?", description: "Use only when the provider could not update the order themselves.", label: "Mark completed" },
    refund: { title: "Refund the customer?", description: `${money(order.amount)} will be returned to the original payment method.`, label: "Issue refund", destructive: true, reason: true },
  };
  const open = status !== "COMPLETED" && status !== "CANCELLED";

  return (
    <AdminPage>
      <PageHeader title={order.number} back={{ href: "/orders", label: "Back to orders" }} description={`Placed ${shortDate(order.createdAt)}`}
        actions={<>
          {open && <Button onClick={() => setDialog("complete")}><CheckCircle2 className="h-4 w-4" />Mark completed</Button>}
          {open && <Button variant="destructive" onClick={() => setDialog("cancel")}><Ban className="h-4 w-4" />Force cancel</Button>}
          {payment === "PAID" && <Button variant="outline" onClick={() => setDialog("refund")}><RotateCcw className="h-4 w-4" />Refund</Button>}
          <Button asChild variant="outline"><Link href="/disputes"><Scale className="h-4 w-4" />Open dispute</Link></Button>
        </>} />

      <div className="flex flex-wrap items-center gap-2"><StatusBadge status={status} /><StatusBadge status={payment} label={`Payment ${payment.toLowerCase()}`} /><span className="text-xs text-muted-foreground">via {order.method}</span></div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Order timeline">
            <ol className="space-y-5">
              {steps.map((s, i) => {
                const done = status === "CANCELLED" ? i === 0 || i === 3 : i <= reached;
                const isEnd = i === 3;
                const bad = isEnd && status === "CANCELLED";
                return (
                  <li key={s.key} className="relative flex gap-3">
                    {i < steps.length - 1 && <span className={cn("absolute left-[11px] top-6 h-[calc(100%+4px)] w-px", status !== "CANCELLED" && i < reached ? "bg-primary" : "bg-border")} />}
                    <span className={cn("z-10 flex h-6 w-6 items-center justify-center rounded-full", bad ? "bg-rose-500 text-white" : done ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground")}>
                      {done ? (bad ? <Ban className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />) : <Circle className="h-3 w-3" />}
                    </span>
                    <div><p className={cn("text-sm font-semibold", !done && "text-muted-foreground")}>{s.title}</p>
                      <p className="text-xs text-muted-foreground">{done ? shortDate(s.date) : "Pending"}</p></div>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <Panel title="Service & schedule">
            <div className="mb-4 flex items-center gap-3">
              {service && /* eslint-disable-next-line @next/next/no-img-element */ <img src={service.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}
              <div className="min-w-0"><p className="text-sm font-semibold">{service?.title}</p>{service && <Link href={`/services/${service.id}`} className="text-xs text-primary hover:underline">View service</Link>}</div>
            </div>
            <DetailList items={[
              { label: "Scheduled date", value: <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{shortDate(order.scheduledAt)}</span> },
              { label: "Time slot", value: <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{order.slot}</span> },
              { label: "Service address", value: <span className="inline-flex items-start gap-1"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{order.address}</span> },
              { label: "Customer notes", value: order.notes || "None" },
            ]} />
          </Panel>

          <Panel title="Internal notes" description="Visible to admins only">
            <div className="space-y-3">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note about this order…" />
              <Button size="sm" disabled={!note.trim()} onClick={() => { setNotes((n) => [{ id: `n-${Date.now()}`, text: note.trim(), date: TODAY }, ...n]); push("Internal note added"); setNote(""); toast.success("Note saved"); }}><NotebookPen className="h-4 w-4" />Add note</Button>
              {notes.length > 0 && <ul className="space-y-2">{notes.map((n) => <li key={n.id} className="rounded-xl bg-muted/60 px-3 py-2 text-sm">{n.text}<span className="mt-0.5 block text-[11px] text-muted-foreground">You · {shortDate(n.date)}</span></li>)}</ul>}
            </div>
          </Panel>

          <Panel title="Activity log">
            <ul className="space-y-3">{log.map((l) => <li key={l.id} className="flex gap-3 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary/60" /><div><p>{l.text}</p><p className="text-[11px] text-muted-foreground">{shortDate(l.date || daysAgo(0))} · {l.by}</p></div></li>)}</ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            {customer && <div className="space-y-3"><PersonCell name={customer.name} sub={customer.email} avatar={customer.avatar} />
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5" />{customer.phone}</p>
              <Button asChild variant="outline" size="sm" className="w-full"><Link href={`/customers/${customer.id}`}>View customer</Link></Button></div>}
          </Panel>
          <Panel title="Provider">
            {provider && <div className="space-y-3"><PersonCell name={provider.name} sub={provider.email} avatar={provider.avatar} />
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5" />{provider.phone}</p>
              <Button asChild variant="outline" size="sm" className="w-full"><Link href={`/providers/${provider.id}`}>View provider</Link></Button></div>}
          </Panel>
          <Panel title="Payment breakdown" action={<ReceiptText className="h-4 w-4 text-muted-foreground" />}>
            <dl className="space-y-2.5 text-sm">
              <Row k="Service price" v={money(servicePrice)} />
              <Row k="Customer service fee" v={money(PLATFORM_FEE)} />
              <div className="border-t border-border/70 pt-2.5"><Row k="Customer paid" v={money(order.amount)} bold /></div>
              <Row k="Platform commission" v={`− ${money(order.commission)}`} muted />
              <Row k="Provider payout" v={money(payout)} bold />
              <div className="rounded-xl bg-primary/5 px-3 py-2"><Row k="Platform revenue" v={money(platformRevenue)} bold /></div>
            </dl>
          </Panel>
        </div>
      </div>

      {dialog && <ConfirmDialog open onOpenChange={(o) => !o && setDialog(null)} title={dlg[dialog].title} description={dlg[dialog].description} confirmLabel={dlg[dialog].label}
        destructive={dlg[dialog].destructive} withReason={dlg[dialog].reason} onConfirm={(r) => run(dialog, r)} />}
    </AdminPage>
  );
}

function Row({ k, v, bold, muted }: { k: string; v: string; bold?: boolean; muted?: boolean }) {
  return <div className="flex items-center justify-between"><dt className={cn("text-muted-foreground", bold && "font-semibold text-foreground")}>{k}</dt><dd className={cn(bold && "font-bold", muted && "text-muted-foreground")}>{v}</dd></div>;
}
