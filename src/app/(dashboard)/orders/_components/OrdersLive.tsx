"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Ban, CheckCircle2, ChevronLeft, ChevronRight, Clock, Inbox, Loader2, RefreshCw, Search, ShoppingBag, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPage, EmptyState, PageHeader, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { FilterPills } from "../../_market/parts";
import { cn } from "@/lib/utils";
import type { ApiOrder, OrderSort } from "@/features/orders/api";
import { PAYMENT_STATUSES, STATUSES, dayLabel, label } from "@/features/orders/adapter";
import { useAdminOrders, useProviderOptions } from "@/features/orders/hooks";

const LIMIT = 10;
type Tab = "ALL" | (typeof STATUSES)[number];

function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Search-select over /admin/providers. */
function ProviderFilter({ value, onChange }: { value: { id: string; name: string } | null; onChange: (p: { id: string; name: string } | null) => void }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const term = useDebounced(text);
  const q = useProviderOptions(term);
  if (value) {
    return <span className="inline-flex h-12 items-center gap-2 rounded-md border border-border bg-muted/30 px-4 text-sm font-medium">{value.name}<button type="button" aria-label="Clear provider" onClick={() => onChange(null)}><X className="h-4 w-4 text-muted-foreground" /></button></span>;
  }
  return (
    <div className="relative">
      <Input value={text} onChange={(e) => { setText(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Provider…" aria-label="Filter by provider" className="h-12 w-[200px] rounded-md text-sm" />
      {open && (
        <ul className="absolute z-20 mt-1 max-h-64 w-72 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg">
          {q.isLoading && <li className="px-3 py-2 text-sm text-muted-foreground">Searching…</li>}
          {q.data?.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No providers found</li>}
          {q.data?.map((p) => (
            <li key={p.id}><button type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent" onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onChange({ id: p.id, name: p.businessName ?? p.name }); setText(""); setOpen(false); }}>
              <span className="block font-medium">{p.businessName ?? p.name}</span><span className="block text-xs text-muted-foreground">{p.email}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Orders backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_ORDERS=true). Filtering, sorting and paging happen on the server. */
export default function OrdersLive() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("ALL");
  const [payment, setPayment] = useState("all");
  const [provider, setProvider] = useState<{ id: string; name: string } | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<OrderSort>("newest");
  const [page, setPage] = useState(1);
  const dSearch = useDebounced(search);

  const q = useAdminOrders({
    page, limit: LIMIT, sort, search: dSearch.trim() || undefined, status: tab === "ALL" ? undefined : tab,
    paymentStatus: payment === "all" ? undefined : payment, providerId: provider?.id, from: from || undefined, to: to || undefined,
  });
  const counts = q.data?.meta?.counts ?? {};
  const n = (s: (typeof STATUSES)[number]) => counts[s] ?? 0;
  const total = STATUSES.reduce((a, s) => a + n(s), 0);
  const rows = q.data?.data ?? [];
  const meta = q.data?.meta;
  const pages = Math.max(1, meta?.totalPages ?? 1);
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  const toggle = (asc: OrderSort, desc: OrderSort) => { setSort((s) => (s === desc ? asc : desc)); setPage(1); };
  const arrow = (asc: OrderSort, desc: OrderSort) => (sort === asc ? <ArrowUp className="h-3 w-3" /> : sort === desc ? <ArrowDown className="h-3 w-3" /> : null);
  const th = "px-5 py-4 font-semibold";
  const sortable = "cursor-pointer select-none hover:text-foreground";

  return (
    <AdminPage>
      <PageHeader title="Orders" description="Monitor every order placed on the platform." />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total orders" value={total} icon={ShoppingBag} hint={`${n("PENDING")} pending`} />
        <StatCard label="In progress" value={n("IN_PROGRESS") + n("CONFIRMED")} icon={Clock} tone="violet" hint="confirmed + in progress" />
        <StatCard label="Completed" value={n("COMPLETED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Cancelled" value={n("CANCELLED")} icon={XCircle} tone="rose" hint={total ? `${Math.round((n("CANCELLED") / total) * 100)}% of orders` : undefined} />
      </div>
      <FilterPills<Tab> value={tab} onChange={reset(setTab)} items={[{ value: "ALL", label: "All", count: total }, ...STATUSES.map((s) => ({ value: s as Tab, label: label(s), count: n(s) }))]} />

      <div className="overflow-hidden rounded-md border border-border/70 bg-card">
        <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search order no., customer, provider, service…" aria-label="Search" className="h-12 rounded-md bg-muted/30 pl-11 pr-4 text-sm" />
            </div>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <Select value={payment} onValueChange={reset(setPayment)}>
                <SelectTrigger aria-label="Payment status" className="h-12 min-w-[160px] rounded-md text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Payment: All</SelectItem>
                  {PAYMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{label(s)}</SelectItem>)}
                </SelectContent>
              </Select>
              <ProviderFilter value={provider} onChange={reset(setProvider)} />
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Input type="date" value={from} max={to || undefined} onChange={(e) => reset(setFrom)(e.target.value)} aria-label="Scheduled from" className="h-12 w-[150px] rounded-md text-sm" />
                <span>to</span>
                <Input type="date" value={to} min={from || undefined} onChange={(e) => reset(setTo)(e.target.value)} aria-label="Scheduled to" className="h-12 w-[150px] rounded-md text-sm" />
              </div>
              {q.isFetching && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
            </div>
          </div>
        </div>

        {q.isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : q.isError ? (
          <div className="space-y-4 p-6">
            <EmptyState icon={Ban} title="Could not load orders" description={q.error instanceof Error ? q.error.message : "Please try again."} />
            <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className={cn(th, sortable)} onClick={() => toggle("oldest", "newest")}><span className="inline-flex items-center gap-1">Order{arrow("oldest", "newest")}</span></th>
                  <th className={th}>Customer</th>
                  <th className={th}>Provider</th>
                  <th className={th}>Service</th>
                  <th className={cn(th, sortable)} onClick={() => toggle("scheduled_asc", "scheduled_desc")}><span className="inline-flex items-center gap-1">Scheduled{arrow("scheduled_asc", "scheduled_desc")}</span></th>
                  <th className={cn(th, sortable, "text-right")} onClick={() => toggle("total_asc", "total_desc")}><span className="inline-flex items-center gap-1">Total{arrow("total_asc", "total_desc")}</span></th>
                  <th className={cn(th, "pl-8")}>Status</th>
                  <th className={th}>Payment</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o: ApiOrder) => (
                  <tr key={o.id} onClick={() => router.push(`/orders/${o.id}`)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                    <td className="px-5 py-4"><span className="whitespace-nowrap text-sm font-bold text-primary">{o.number}</span></td>
                    <td className="px-5 py-4"><p className="text-sm font-semibold">{o.customer.name}</p><p className="text-xs text-muted-foreground">{o.customer.email}</p></td>
                    <td className="px-5 py-4"><span className="text-sm font-medium">{o.provider.name}</span></td>
                    <td className="px-5 py-4"><span className="line-clamp-1 max-w-[220px] text-sm">{o.service.title}</span></td>
                    <td className="px-5 py-4"><div className="whitespace-nowrap text-sm"><p className="font-semibold">{dayLabel(o.date)}</p><p className="text-muted-foreground">{o.slot ?? "—"}</p></div></td>
                    <td className="px-5 py-4 text-right"><span className="text-base font-bold">{money(o.total)}</span></td>
                    <td className="px-5 py-4 pl-8"><StatusBadge status={o.status} /></td>
                    <td className="px-5 py-4"><StatusBadge status={o.paymentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground"><Inbox className="h-8 w-8" /><p className="text-sm">No orders found</p></div>}
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-border/60 px-5 py-3.5 text-xs text-muted-foreground sm:flex-row">
          <span>{!meta || meta.total === 0 ? "0 results" : `Showing ${(meta.page - 1) * meta.limit + 1}–${Math.min(meta.page * meta.limit, meta.total)} of ${meta.total}`}</span>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon" className="h-9 w-9 rounded-sm" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
            {Array.from({ length: pages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
              .reduce<(number | "...")[]>((acc, p, idx, arr) => {
                if (idx > 0 && p - arr[idx - 1]! > 1) acc.push("...");
                acc.push(p);
                return acc;
              }, [])
              .map((item, idx) =>
                item === "..." ? (
                  <span key={`dots-${idx}`} className="flex h-9 w-9 items-center justify-center text-xs text-muted-foreground">…</span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPage(item)}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-sm text-xs font-semibold transition-colors",
                      item === page
                        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                        : "border border-border/80 bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {item}
                  </button>
                ),
              )}
            <Button variant="outline" size="icon" className="h-9 w-9 rounded-sm" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>
    </AdminPage>
  );
}
