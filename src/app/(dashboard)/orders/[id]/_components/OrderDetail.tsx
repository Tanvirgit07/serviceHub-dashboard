"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Calendar, Check, CheckCircle2, Circle, Clock, MapPin, Mail, NotebookPen, Phone, ReceiptText, RotateCcw, Scale, ShoppingBag, History, Truck, UserRound, Store, Wallet, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, DetailList, EmptyState, PageHeader, PersonCell, StatusBadge, money, shortDate } from "@/components/admin/ui";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty, stripHtml } from "@/lib/richText";
import { RichConfirmDialog, SectionTitle } from "../../../_market/parts";
import { cn } from "@/lib/utils";
import { USE_BACKEND_ORDERS } from "@/lib/backend";
import OrderDetailLive from "./OrderDetailLive";
import { getOrder, getCustomer, getProvider, getService, TODAY, daysAgo, type OrderStatus, type PaymentStatus } from "@/data/adminData";

const PLATFORM_FEE = 5; // flat customer service fee included in every order amount
type Action = "cancel" | "complete" | "refund";
interface Log { id: string; text: string; date: string; by: string }

const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function OrderDetailDummy({ id }: { id: string }) {
  const order = getOrder(id);
  const [status, setStatus] = useState<OrderStatus | null>(order?.status ?? null);
  const [payment, setPayment] = useState<PaymentStatus | null>(order?.paymentStatus ?? null);
  const [dialog, setDialog] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState<{ id: string; html: string; date: string }[]>([]);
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
    if (a === "cancel") { setStatus("CANCELLED"); push(`Order force-cancelled${reason ? `: ${stripHtml(reason)}` : ""}`); toast.success("Order cancelled"); }
    if (a === "complete") { setStatus("COMPLETED"); push("Marked as completed by admin"); toast.success("Order marked as completed"); }
    if (a === "refund") { setPayment("REFUNDED"); push(`Refund of ${money(order.amount)} issued${reason ? `: ${stripHtml(reason)}` : ""}`); toast.success(`${money(order.amount)} refunded to customer`); }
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
          {open && <Button className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => setDialog("complete")}><CheckCircle2 className="h-4 w-4" />Mark completed</Button>}
          {open && <Button variant="destructive" className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => setDialog("cancel")}><Ban className="h-4 w-4" />Force cancel</Button>}
          {payment === "PAID" && <Button variant="outline" className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => setDialog("refund")}><RotateCcw className="h-4 w-4" />Refund</Button>}
          <Button asChild variant="outline" className="h-11 gap-2 rounded-xl px-5 font-semibold"><Link href="/disputes"><Scale className="h-4 w-4" />Open dispute</Link></Button>
        </>} />

      {/* Hero */}
      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-5">
            {service && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={service.image} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover sm:h-24 sm:w-24" />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5"><StatusBadge status={status} /><StatusBadge status={payment} label={`Payment ${payment.toLowerCase()}`} /><span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold"><CreditCard className="h-3.5 w-3.5" />{order.method}</span></div>
              <p className="mt-2 truncate text-xl font-extrabold tracking-tight">{service?.title}</p>
              {service && <Link href={`/services/${service.id}`} className="text-sm font-medium text-primary hover:underline">View service</Link>}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 lg:w-[480px]">
            <div className="rounded-2xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Customer paid</p><p className="mt-1 text-xl font-extrabold">{money(order.amount)}</p></div>
            <div className="rounded-2xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Provider payout</p><p className="mt-1 text-xl font-extrabold">{money(payout)}</p></div>
            <div className="rounded-2xl bg-primary/10 p-4"><p className="text-xs text-primary">Platform revenue</p><p className="mt-1 text-xl font-extrabold text-primary">{money(platformRevenue)}</p></div>
          </div>
        </div>

        {/* Progress */}
        <div className="border-t border-border/60 bg-muted/20 px-6 py-5 sm:px-8">
          <ol className="grid gap-4 sm:grid-cols-4">
            {steps.map((st, i) => {
              const done = status === "CANCELLED" ? i === 0 || i === 3 : i <= reached;
              const bad = i === 3 && status === "CANCELLED";
              return (
                <li key={st.key} className="relative flex items-start gap-3">
                  <span className={cn("z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", bad ? "bg-rose-500 text-white" : done ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground")}>
                    {done ? (bad ? <Ban className="h-4 w-4" /> : <Check className="h-4 w-4" />) : <Circle className="h-3.5 w-3.5" />}
                  </span>
                  <div><p className={cn("text-sm font-semibold", !done && "text-muted-foreground")}>{st.title}</p><p className="text-xs text-muted-foreground">{done ? shortDate(st.date) : "Pending"}</p></div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={Truck} title="Service & schedule" /></div>
            <div className="p-6">
              <DetailList items={[
                { label: "Scheduled date", value: <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-primary" />{shortDate(order.scheduledAt)}</span> },
                { label: "Time slot", value: <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary" />{order.slot}</span> },
                { label: "Service address", value: <span className="inline-flex items-start gap-1.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{order.address}</span> },
                { label: "Customer notes", value: order.notes || "None" },
              ]} />
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={NotebookPen} title="Internal notes" description="Visible to admins only" /></div>
            <div className="space-y-4 p-6">
              <RichTextEditor value={note} onChange={setNote} placeholder="Add an internal note about this order…" minHeight={130} />
              <Button className="h-11 gap-2 rounded-xl px-5 font-semibold" disabled={isRichTextEmpty(note)} onClick={() => { setNotes((n) => [{ id: `n-${Date.now()}`, html: note, date: TODAY }, ...n]); push("Internal note added"); setNote(""); toast.success("Note saved"); }}><NotebookPen className="h-4 w-4" />Add note</Button>
              {notes.length > 0 && <ul className="space-y-3">{notes.map((n) => <li key={n.id} className="rounded-2xl bg-muted/50 px-4 py-3 text-sm"><RichText html={n.html} /><span className="mt-1.5 block text-xs text-muted-foreground">You · {shortDate(n.date)}</span></li>)}</ul>}
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={History} title="Activity log" /></div>
            <ul className="relative m-6 space-y-5 border-l border-border pl-6">
              {log.map((l) => <li key={l.id} className="relative"><span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full bg-primary ring-4 ring-card" /><p className="text-sm font-medium">{l.text}</p><p className="mt-0.5 text-xs text-muted-foreground">{shortDate(l.date || daysAgo(0))} · {l.by}</p></li>)}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={UserRound} title="Customer" /></div>
            <div className="p-6">{customer && <div className="space-y-4"><PersonCell name={customer.name} sub={customer.email} avatar={customer.avatar} />
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Phone className="h-4 w-4" />{customer.phone}</p>
              <Button asChild variant="outline" className="h-11 w-full rounded-xl font-semibold"><Link href={`/customers/${customer.id}`}>View customer</Link></Button></div>}</div>
          </section>
          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={Store} title="Provider" /></div>
            <div className="p-6">{provider && <div className="space-y-4"><PersonCell name={provider.name} sub={provider.email} avatar={provider.avatar} />
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Mail className="h-4 w-4" />{provider.phone}</p>
              <Button asChild variant="outline" className="h-11 w-full rounded-xl font-semibold"><Link href={`/providers/${provider.id}`}>View provider</Link></Button></div>}</div>
          </section>
          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={ReceiptText} title="Payment breakdown" /></div>
            <dl className="space-y-3 p-6 text-sm">
              <Row k="Service price" v={money(servicePrice)} />
              <Row k="Customer service fee" v={money(PLATFORM_FEE)} />
              <div className="border-t border-border/70 pt-3"><Row k="Customer paid" v={money(order.amount)} bold /></div>
              <Row k="Platform commission" v={`− ${money(order.commission)}`} muted />
              <Row k="Provider payout" v={money(payout)} bold />
              <div className="flex items-center justify-between rounded-2xl bg-primary/10 px-4 py-3"><dt className="inline-flex items-center gap-2 font-semibold text-primary"><Wallet className="h-4 w-4" />Platform revenue</dt><dd className="text-lg font-extrabold text-primary">{money(platformRevenue)}</dd></div>
            </dl>
          </section>
        </div>
      </div>

      {dialog && <RichConfirmDialog open onOpenChange={(o) => !o && setDialog(null)} title={dlg[dialog].title} description={dlg[dialog].description} confirmLabel={dlg[dialog].label}
        destructive={dlg[dialog].destructive} withReason={dlg[dialog].reason} onConfirm={(r) => run(dialog, r)} />}
    </AdminPage>
  );
}

export default function OrderDetail({ id }: { id: string }) {
  return USE_BACKEND_ORDERS ? <OrderDetailLive id={id} /> : <OrderDetailDummy id={id} />;
}

function Row({ k, v, bold, muted }: { k: string; v: string; bold?: boolean; muted?: boolean }) {
  return <div className="flex items-center justify-between"><dt className={cn("text-muted-foreground", bold && "font-semibold text-foreground")}>{k}</dt><dd className={cn(bold && "font-bold", muted && "text-muted-foreground")}>{v}</dd></div>;
}
