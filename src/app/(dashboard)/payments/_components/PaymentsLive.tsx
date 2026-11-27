"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Clock, Download, Loader2, Search, Undo2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, PageHeader, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { FilterPills } from "../../_market/parts";
import { DateRange, LIMIT, ListState, Pager, ProviderPicker, card, th, useDebounced } from "../../_finance/parts";
import { cn } from "@/lib/utils";
import type { ApiAdminPayment, PaymentSort, PaymentStatus } from "@/features/payments/api";
import { METHODS, METHOD_LABEL, PAYMENT_STATUSES, dateTime, label, loadMessage } from "@/features/payments/adapter";
import { useAdminPayment, useAdminPayments, useExportPayments } from "@/features/payments/hooks";
import LedgerPanel from "./LedgerPanel";

type Tab = "ALL" | PaymentStatus;

function Breakdown({ p }: { p: ApiAdminPayment }) {
  const b = p.breakdown;
  if (!b) return <p className="text-sm text-muted-foreground">The breakdown is calculated once the payment is paid.</p>;
  return (
    <DetailList items={[
      { label: `Commission (${b.commissionRate}%)`, value: money(b.commission) }, { label: "Platform fee", value: money(b.platformFee) },
      { label: "Tax", value: money(b.tax) }, { label: "Provider earning", value: <span className="font-semibold">{money(b.providerEarning)}</span> },
      { label: "Earning released", value: p.earningReleasedAt ? dateTime(p.earningReleasedAt) : "Not yet (order not completed)" },
    ]} />
  );
}

function PaymentDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const q = useAdminPayment(id);
  const p = q.data;
  const h = "mb-2 text-sm font-bold";
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl gap-0 overflow-y-auto rounded-3xl p-0">
        <DialogHeader className="border-b border-border/60 bg-muted/30 px-6 py-5">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold">{p?.number ?? "Payment"}{p && <StatusBadge status={p.status} />}</DialogTitle>
          <DialogDescription>{p ? `${p.service.title} · ${dateTime(p.createdAt)}` : "Loading…"}</DialogDescription>
        </DialogHeader>
        {q.isLoading ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          : q.isError || !p ? <p className="px-6 py-10 text-center text-sm text-muted-foreground">{loadMessage(q.error)}</p> : (
          <div className="space-y-6 px-6 py-6">
            <DetailList items={[
              { label: "Order", value: <Link href={`/orders/${p.order.id}`} className="text-primary hover:underline">{p.order.number}</Link> },
              { label: "Amount", value: <span className="font-semibold">{money(p.amount)}</span> }, { label: "Method", value: METHOD_LABEL[p.method] },
              { label: "Customer", value: `${p.customer.name} · ${p.customer.email}` }, { label: "Provider", value: p.provider.name },
              { label: "Gateway", value: `${p.gateway}${p.gatewayRef ? ` · ${p.gatewayRef}` : ""}` }, { label: "Gateway fee", value: money(p.gatewayFee) },
              { label: "Receipt", value: p.receiptNo ?? "—" }, { label: "Paid at", value: dateTime(p.paidAt) },
              { label: "Refunded", value: `${money(p.refundedAmount)} (refundable ${money(p.refundable)})` },
              ...(p.failureReason ? [{ label: "Failure reason", value: <span className="text-rose-600">{p.failureReason}</span> }] : []),
            ]} />
            <div><h3 className={h}>Earnings breakdown</h3><Breakdown p={p} /></div>
            <div>
              <h3 className={h}>Refunds</h3>
              {p.refunds.length === 0 ? <p className="text-sm text-muted-foreground">No refunds on this payment.</p> : (
                <ul className="space-y-2">{p.refunds.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 px-4 py-3 text-sm">
                    <span><span className="font-semibold">{r.number}</span> <span className="text-muted-foreground">· {dateTime(r.createdAt)}</span></span>
                    <span className="flex items-center gap-3"><span className="font-semibold">{money(r.amount)}</span><StatusBadge status={r.status === "REQUESTED" ? "PENDING" : r.status} label={label(r.status)} /></span>
                  </li>))}
                </ul>)}
              <Link href="/refunds" className="mt-2 inline-block text-sm text-primary hover:underline">Open refunds queue</Link>
            </div>
            <div>
              <h3 className={h}>Gateway events</h3>
              {p.events.length === 0 ? <p className="text-sm text-muted-foreground">No gateway events recorded.</p> : (
                <ol className="space-y-3 border-l border-border pl-4">{p.events.map((e) => (
                  <li key={e.eventId} className="relative"><span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                    <p className="text-sm font-semibold">{e.type} <span className="font-normal text-muted-foreground">· {e.outcome}</span></p>
                    <p className="text-xs text-muted-foreground">{dateTime(e.occurredAt)}{e.note ? ` · ${e.note}` : ""}</p></li>))}
                </ol>)}
            </div>
            <div>
              <h3 className={h}>Ledger lines</h3>
              {p.ledger.length === 0 ? <p className="text-sm text-muted-foreground">No ledger entries yet.</p> : (
                <div className="overflow-x-auto rounded-2xl border border-border/70"><table className="w-full min-w-[480px] text-left text-sm">
                  <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Account</th><th className="px-4 py-3">Dir.</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
                  <tbody>{p.ledger.map((l) => (<tr key={l.id} className="border-b border-border/50 last:border-0"><td className="px-4 py-3">{label(l.kind)}</td><td className="px-4 py-3">{label(l.account)}</td><td className="px-4 py-3">{label(l.direction)}</td><td className="px-4 py-3 text-right font-semibold">{money(l.amount)}</td></tr>))}</tbody></table></div>)}
            </div>
          </div>)}
      </DialogContent>
    </Dialog>
  );
}

/** Payments backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_PAYMENTS=true). Filtering, sorting and paging happen on the server. */
export default function PaymentsLive() {
  const [view, setView] = useState("payments");
  const [tab, setTab] = useState<Tab>("ALL");
  const [method, setMethod] = useState("all");
  const [provider, setProvider] = useState<{ id: string; name: string } | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<PaymentSort>("newest");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const dSearch = useDebounced(search);

  // /payments?search=PAY-70001 (used by links from the refunds queue)
  useEffect(() => { const s = new URLSearchParams(window.location.search).get("search"); if (s) setSearch(s); }, []);

  const filter = { search: dSearch.trim() || undefined, status: tab === "ALL" ? undefined : tab, method: method === "all" ? undefined : method, providerId: provider?.id, from: from || undefined, to: to || undefined, sort };
  const q = useAdminPayments({ page, limit: LIMIT, ...filter });
  const exporter = useExportPayments();
  const counts = q.data?.meta?.counts ?? {};
  const totals = q.data?.meta?.totals;
  const n = (s: PaymentStatus) => counts[s] ?? 0;
  const total = PAYMENT_STATUSES.reduce((a, s) => a + n(s), 0);
  const rows = q.data?.data ?? [];
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const toggle = (asc: PaymentSort, desc: PaymentSort) => { setSort((s) => (s === desc ? asc : desc)); setPage(1); };
  const arrow = (asc: PaymentSort, desc: PaymentSort) => (sort === asc ? <ArrowUp className="h-3 w-3" /> : sort === desc ? <ArrowDown className="h-3 w-3" /> : null);
  const sortable = "cursor-pointer select-none hover:text-foreground";

  return (
    <AdminPage>
      <PageHeader title="Payments" description="Every transaction on the platform — track status, gateway references and where the money goes."
        actions={view === "payments" ? <Button variant="outline" className="h-11 gap-2 rounded-xl" disabled={exporter.isPending} onClick={() => exporter.mutate(filter)}>{exporter.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Export CSV</Button> : undefined} />
      <Tabs value={view} onChange={setView} items={[{ value: "payments", label: "Payments" }, { value: "ledger", label: "Ledger" }]} />

      {view === "ledger" ? <LedgerPanel /> : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Collected" value={money(totals?.collected ?? 0)} icon={Wallet} hint={`${n("PAID")} paid`} />
            <StatCard label="Refunded" value={money(totals?.refunded ?? 0)} icon={Undo2} tone="violet" hint={`${n("REFUNDED") + n("PARTIALLY_REFUNDED")} refunded payments`} />
            <StatCard label="Failed" value={n("FAILED")} icon={AlertTriangle} tone="rose" hint="need attention" />
            <StatCard label="Pending" value={n("PENDING")} icon={Clock} tone="amber" hint="awaiting payment" />
          </div>
          <FilterPills<Tab> value={tab} onChange={reset(setTab)} items={[{ value: "ALL", label: "All", count: total }, ...PAYMENT_STATUSES.map((s) => ({ value: s as Tab, label: label(s), count: n(s) }))]} />

          <div className={card}>
            <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-sm">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search payment, gateway ref, customer, provider…" aria-label="Search" className="h-12 rounded-xl bg-muted/30 pl-11 pr-4 text-sm" />
              </div>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <Select value={method} onValueChange={reset(setMethod)}>
                  <SelectTrigger aria-label="Method" className="h-12 min-w-[150px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Method: All</SelectItem>{METHODS.map((m) => <SelectItem key={m} value={m}>{METHOD_LABEL[m]}</SelectItem>)}</SelectContent>
                </Select>
                <ProviderPicker value={provider} onChange={reset(setProvider)} />
                <DateRange from={from} to={to} onFrom={reset(setFrom)} onTo={reset(setTo)} what="Created" />
                {q.isFetching && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
              </div>
            </div>

            <ListState q={q} rows={rows.length} noun="payments">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                      <th className={cn(th, sortable)} onClick={() => toggle("oldest", "newest")}><span className="inline-flex items-center gap-1">Payment{arrow("oldest", "newest")}</span></th>
                      <th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Provider</th><th className={th}>Method</th>
                      <th className={cn(th, sortable, "text-right")} onClick={() => toggle("amount_asc", "amount_desc")}><span className="inline-flex items-center gap-1">Amount{arrow("amount_asc", "amount_desc")}</span></th>
                      <th className={cn(th, "text-right")}>Gateway fee</th><th className={th}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} onClick={() => setOpen(r.id)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                        <td className="px-5 py-4"><p className="font-semibold">{r.number}</p><p className="text-xs text-muted-foreground">{r.gatewayRef ?? dateTime(r.createdAt)}</p></td>
                        <td className="px-5 py-4"><Link href={`/orders/${r.order.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-primary hover:underline">{r.order.number}</Link></td>
                        <td className="px-5 py-4"><p className="text-sm font-semibold">{r.customer.name}</p><p className="text-xs text-muted-foreground">{r.customer.email}</p></td>
                        <td className="px-5 py-4 text-sm">{r.provider.name}</td>
                        <td className="px-5 py-4 text-sm">{METHOD_LABEL[r.method]}</td>
                        <td className="px-5 py-4 text-right font-semibold">{money(r.amount)}</td>
                        <td className="px-5 py-4 text-right text-muted-foreground">{money(r.gatewayFee)}</td>
                        <td className="px-5 py-4"><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ListState>
            <Pager meta={q.data?.meta} page={page} onPage={setPage} />
          </div>
          <p className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5" />Refunds are decided in the Refunds queue; this page is read-only. Export uses the filters above (max 5,000 rows).</p>
        </>
      )}
      {open && <PaymentDetail id={open} onClose={() => setOpen(null)} />}
    </AdminPage>
  );
}
