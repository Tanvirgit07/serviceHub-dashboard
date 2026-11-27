"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Ban, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, Clock, Hourglass, List, Loader2, Lock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPage, EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { cn } from "@/lib/utils";
import type { ApiOrder, ApiOrderStatus } from "@/features/orders/api";
import { STATUSES, dayLabel, label, todayIso } from "@/features/orders/adapter";
import { useBookingsCalendar, useProviderOptions } from "@/features/orders/hooks";

const CHIP: Record<ApiOrderStatus, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  CONFIRMED: "bg-primary/15 text-primary",
  IN_PROGRESS: "bg-violet-500/15 text-violet-700 dark:text-violet-400",
  COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  CANCELLED: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
  NO_SHOW: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
};
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

const columns: Column<ApiOrder>[] = [
  { key: "no", header: "Order", sortable: true, value: (b) => b.number, render: (b) => <span className="whitespace-nowrap text-sm font-bold text-primary">{b.number}</span> },
  { key: "date", header: "Scheduled", sortable: true, value: (b) => (b.date ?? "") + (b.slot ?? ""), render: (b) => <div className="text-sm"><p className="font-semibold">{dayLabel(b.date)}</p><p className="text-muted-foreground">{b.slot ?? "—"}</p></div> },
  { key: "customer", header: "Customer", render: (b) => <span className="text-sm font-medium">{b.customer.name}</span> },
  { key: "provider", header: "Provider", render: (b) => <span className="text-sm font-medium">{b.provider.name}</span> },
  { key: "service", header: "Service", render: (b) => <span className="line-clamp-1 max-w-[200px] text-sm">{b.service.title}</span> },
  { key: "status", header: "Status", align: "right", render: (b) => <div className="flex justify-end"><StatusBadge status={b.status} /></div> },
];

/** Bookings calendar backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_ORDERS=true). */
export default function BookingsLive() {
  const today = todayIso();
  const [view, setView] = useState<"calendar" | "table">("calendar");
  const [mode, setMode] = useState<"month" | "week">("month");
  const [status, setStatus] = useState("all");
  const [provider, setProvider] = useState("all");
  const [anchor, setAnchor] = useState(today); // any date inside the visible month/week
  const [day, setDay] = useState(today);
  const providers = useProviderOptions("");

  const range = useMemo(() => {
    const a = new Date(`${anchor}T00:00:00Z`);
    if (mode === "month") {
      const from = `${a.getUTCFullYear()}-${pad(a.getUTCMonth() + 1)}-01`;
      const to = iso(new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)));
      return { from, to };
    }
    const from = addDays(anchor, -a.getUTCDay());
    return { from, to: addDays(from, 6) };
  }, [anchor, mode]);

  const q = useBookingsCalendar({ ...range, providerId: provider === "all" ? undefined : provider, status: status === "all" ? undefined : status });
  const rows = useMemo(() => q.data?.orders ?? [], [q.data]);
  const blocked = useMemo(() => new Set((q.data?.blockedDates ?? []).map((b) => b.date)), [q.data]);
  const blockedReason = useMemo(() => new Map((q.data?.blockedDates ?? []).map((b) => [b.date, b.reason])), [q.data]);
  const byDay = useMemo(() => { const m: Record<string, ApiOrder[]> = {}; rows.forEach((b) => b.date && (m[b.date] ||= []).push(b)); return m; }, [rows]);

  const first = new Date(`${range.from}T00:00:00Z`);
  const cells: (string | null)[] = mode === "week"
    ? Array.from({ length: 7 }, (_, i) => addDays(range.from, i))
    : [...Array(first.getUTCDay()).fill(null), ...Array.from({ length: Number(range.to.slice(8)) }, (_, i) => `${range.from.slice(0, 8)}${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const title = mode === "month"
    ? first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
    : `${dayLabel(range.from)} – ${dayLabel(range.to)}`;
  const shift = (d: number) => {
    const a = new Date(`${anchor}T00:00:00Z`);
    if (mode === "week") return setAnchor(addDays(anchor, d * 7));
    setAnchor(iso(new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + d, 1))));
  };

  const active = (s: ApiOrderStatus) => s === "PENDING" || s === "CONFIRMED" || s === "IN_PROGRESS";
  const todayCount = (byDay[today] ?? []).filter((b) => b.status !== "CANCELLED").length;
  const upcoming = rows.filter((b) => (b.date ?? "") >= today && active(b.status)).length;
  const pending = rows.filter((b) => b.status === "PENDING");
  const selected = byDay[day] ?? [];
  const providerChosen = provider !== "all";

  return (
    <AdminPage>
      <PageHeader title="Bookings" description="Schedule monitoring across all providers. Spot unconfirmed bookings early."
        actions={<div className="inline-flex rounded-2xl border border-border/70 bg-card p-1 shadow-2xs">
          {([["calendar", CalendarDays, "Calendar"], ["table", List, "Table"]] as const).map(([v, Icon, l]) => (
            <button key={v} onClick={() => setView(v)} className={cn("inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all", view === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}><Icon className="h-4 w-4" />{l}</button>
          ))}</div>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Today" value={todayCount} icon={CalendarClock} hint="bookings scheduled" />
        <StatCard label="Upcoming" value={upcoming} icon={CalendarDays} tone="violet" hint="in this range" />
        <StatCard label="Awaiting provider" value={pending.length} icon={Hourglass} tone="amber" hint="pending in this range" />
        <StatCard label="Blocked days" value={providerChosen ? blocked.size : "—"} icon={Lock} tone="rose" hint={providerChosen ? "in this range" : "choose a provider"} />
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Status" className="h-12 min-w-[180px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Status: All</SelectItem>
            {STATUSES.map((st) => <SelectItem key={st} value={st}>{label(st)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={provider} onValueChange={setProvider}>
          <SelectTrigger aria-label="Provider" className="h-12 min-w-[220px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Provider: All</SelectItem>
            {providers.data?.map((p) => <SelectItem key={p.id} value={p.id}>{p.businessName ?? p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {q.isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        <span className="text-sm text-muted-foreground sm:ml-auto"><span className="font-bold text-foreground">{rows.length}</span> bookings</span>
      </div>

      {q.isError ? (
        <>
          <EmptyState icon={Ban} title="Could not load bookings" description={q.error instanceof Error ? q.error.message : "Please try again."} />
          <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
        </>
      ) : view === "calendar" ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-2xs sm:p-6 xl:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-extrabold tracking-tight">{title}</h3>
              <div className="flex items-center gap-1.5">
                <div className="mr-2 inline-flex rounded-xl border border-border/70 p-0.5">
                  {(["month", "week"] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={cn("h-9 rounded-lg px-3 text-sm font-semibold capitalize", mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{m}</button>)}
                </div>
                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" className="h-10 rounded-xl px-4 font-semibold" onClick={() => { setAnchor(today); setDay(today); }}>Today</Button>
                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" onClick={() => shift(1)} aria-label="Next"><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-2xl border border-border bg-border text-sm">
              {WD.map((w) => <div key={w} className="bg-muted/50 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">{w}</div>)}
              {cells.map((d, i) => {
                const list = d ? byDay[d] ?? [] : [];
                const max = mode === "week" ? 8 : 2;
                return (
                  <button key={i} disabled={!d} onClick={() => d && setDay(d)} title={d && blocked.has(d) ? `Blocked${blockedReason.get(d) ? `: ${blockedReason.get(d)}` : ""}` : undefined}
                    className={cn("bg-card p-2 text-left align-top transition-colors hover:bg-accent/40 disabled:cursor-default disabled:bg-muted/20", mode === "week" ? "min-h-[220px]" : "min-h-[92px] sm:min-h-[112px]", d && blocked.has(d) && "bg-rose-500/10", d === day && "ring-2 ring-inset ring-primary")}>
                    {d && <>
                      <div className="flex items-center justify-between">
                        <span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold", d === today && "bg-primary text-primary-foreground")}>{Number(d.slice(8))}</span>
                        {blocked.has(d) && <Lock className="h-3.5 w-3.5 text-rose-500" aria-label="Blocked" />}
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {list.slice(0, max).map((b) => <div key={b.id} className={cn("truncate rounded-md px-1.5 py-0.5 text-xs font-semibold", CHIP[b.status])}>{b.number.replace("ORD-", "#")}</div>)}
                        {list.length > max && <div className="px-1 text-xs font-medium text-muted-foreground">+{list.length - max} more</div>}
                      </div></>}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
              {STATUSES.map((s) => <span key={s} className="inline-flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded", CHIP[s])} />{label(s)}</span>)}
              {providerChosen && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-rose-500/30" />Blocked date</span>}
            </div>
          </section>

          <div className="space-y-6">
            <Panel title={day === today ? "Today" : dayLabel(day)} description={`${selected.length} booking${selected.length === 1 ? "" : "s"}`}>
              {blocked.has(day) && <p className="mb-3 inline-flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400"><Lock className="h-4 w-4" />Provider blocked this day{blockedReason.get(day) ? `: ${blockedReason.get(day)}` : ""}</p>}
              {selected.length === 0 ? <EmptyState icon={CalendarDays} title="No bookings on this day" /> : <ul className="space-y-3">{selected.map((b) => <BookingRow key={b.id} b={b} />)}</ul>}
            </Panel>
            <Panel title="Awaiting provider" description="Pending bookings in the visible range">
              {pending.length === 0 ? <EmptyState icon={Hourglass} title="Nothing pending" /> : <ul className="space-y-3">{pending.slice(0, 6).map((b) => <BookingRow key={b.id} b={b} />)}</ul>}
            </Panel>
          </div>
        </div>
      ) : (
        <DataTable rows={rows} columns={columns} rowHref={(b) => `/orders/${b.id}`} pageSize={10} searchPlaceholder="Search bookings…"
          searchText={(b) => `${b.number} ${b.customer.name} ${b.provider.name} ${b.service.title}`} />
      )}
    </AdminPage>
  );
}

function BookingRow({ b }: { b: ApiOrder }) {
  return (
    <li>
      <Link href={`/orders/${b.id}`} className="block rounded-2xl border border-border/70 bg-background p-4 transition-all hover:border-primary/40 hover:shadow-sm">
        <div className="flex items-center justify-between gap-2"><span className="text-sm font-bold text-primary">{b.number}</span><StatusBadge status={b.status} /></div>
        <p className="mt-1.5 line-clamp-1 text-sm font-medium">{b.service.title}</p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{dayLabel(b.date)} · {b.slot ?? "—"} · {b.customer.name}</p>
      </Link>
    </li>
  );
}
