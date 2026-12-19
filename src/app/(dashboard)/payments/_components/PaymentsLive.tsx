"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Clock, Download, Loader2, Search, Undo2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPage, PageHeader, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { FilterPills } from "../../_market/parts";
import { DateRange, LIMIT, ListState, Pager, ProviderPicker, card, th, useDebounced } from "../../_finance/parts";
import { cn } from "@/lib/utils";
import type { PaymentSort, PaymentStatus } from "@/features/payments/api";
import { METHODS, METHOD_LABEL, PAYMENT_STATUSES, dateTime, label } from "@/features/payments/adapter";
import { useAdminPayments, useExportPayments } from "@/features/payments/hooks";
import LedgerPanel from "./LedgerPanel";

type Tab = "ALL" | PaymentStatus;

/** Payments backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_PAYMENTS=true). Filtering, sorting and paging happen on the server. */
export default function PaymentsLive() {
  const router = useRouter();
  const [view, setView] = useState("payments");
  const [tab, setTab] = useState<Tab>("ALL");
  const [method, setMethod] = useState("all");
  const [provider, setProvider] = useState<{ id: string; name: string } | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<PaymentSort>("newest");
  const [page, setPage] = useState(1);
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
        actions={view === "payments" ? <Button variant="outline" className="h-11 gap-2 rounded-md" disabled={exporter.isPending} onClick={() => exporter.mutate(filter)}>{exporter.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Export CSV</Button> : undefined} />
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
            <div className="flex flex-col gap-3 border-b border-border/60 p-4 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search payment, gateway ref, customer, provider…" aria-label="Search" className="h-9 rounded-md bg-muted/30 pl-9 pr-4 text-sm" />
              </div>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <Select value={method} onValueChange={reset(setMethod)}>
                  <SelectTrigger aria-label="Method" className="h-9 min-w-[150px] rounded-md text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Method: All</SelectItem>{METHODS.map((m) => <SelectItem key={m} value={m}>{METHOD_LABEL[m]}</SelectItem>)}</SelectContent>
                </Select>
                <ProviderPicker value={provider} onChange={reset(setProvider)} />
                <DateRange from={from} to={to} onFrom={reset(setFrom)} onTo={reset(setTo)} what="Created" />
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
                      <tr key={r.id} onClick={() => router.push(`/payments/${r.id}`)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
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
    </AdminPage>
  );
}
