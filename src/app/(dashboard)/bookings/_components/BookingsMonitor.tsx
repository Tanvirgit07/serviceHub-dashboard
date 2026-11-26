"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, Clock, List, Repeat, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminPage, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { cn } from "@/lib/utils";
import { PROVIDERS, TODAY, getCustomer, getProvider, getService, getBusiness, type OrderStatus } from "@/data/adminData";
import { BOOKINGS, type Booking } from "@/data/bookingsData";

const CHIP: Record<OrderStatus, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  CONFIRMED: "bg-primary/15 text-primary",
  IN_PROGRESS: "bg-violet-500/15 text-violet-700 dark:text-violet-400",
  COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  CANCELLED: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
};
const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n: number) => String(n).padStart(2, "0");

const columns: Column<Booking>[] = [
  { key: "no", header: "Order", sortable: true, value: (b) => b.number, render: (b) => <span className="whitespace-nowrap font-semibold text-primary">{b.number}</span> },
  { key: "date", header: "Scheduled", sortable: true, value: (b) => b.date + b.slot, render: (b) => <div className="text-xs"><p className="font-medium">{shortDate(b.date)}</p><p className="text-muted-foreground">{b.slot}</p></div> },
  { key: "customer", header: "Customer", render: (b) => { const c = getCustomer(b.customerId); return <PersonCell name={c?.name ?? "—"} avatar={c?.avatar} />; } },
  { key: "provider", header: "Provider", render: (b) => <span className="text-xs font-medium">{getBusiness(getProvider(b.providerId)?.businessId ?? "")?.name ?? getProvider(b.providerId)?.name}</span> },
  { key: "service", header: "Service", render: (b) => <span className="line-clamp-1 max-w-[180px] text-xs">{getService(b.serviceId)?.title}</span> },
  { key: "risk", header: "Risk", render: (b) => b.risks.length ? <div className="flex flex-wrap gap-1">{b.risks.map((r) => <Badge key={r} variant="warning">{r}</Badge>)}</div> : <span className="text-xs text-muted-foreground">—</span> },
  { key: "status", header: "Status", render: (b) => <StatusBadge status={b.status} /> },
];

export default function BookingsMonitor() {
  const [view, setView] = useState<"calendar" | "table">("calendar");
  const [status, setStatus] = useState("all");
  const [provider, setProvider] = useState("all");
  const [month, setMonth] = useState({ y: 2026, m: 10 }); // Nov 2026 (0-based)
  const [day, setDay] = useState<string>(TODAY);

  const rows = useMemo(() => BOOKINGS.filter((b) => (status === "all" || b.status === status) && (provider === "all" || b.providerId === provider)), [status, provider]);
  const byDay = useMemo(() => { const m: Record<string, Booking[]> = {}; rows.forEach((b) => (m[b.date] ||= []).push(b)); return m; }, [rows]);

  const first = new Date(Date.UTC(month.y, month.m, 1));
  const daysInMonth = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(first.getUTCDay()).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => `${month.y}-${pad(month.m + 1)}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const monthLabel = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const shift = (d: number) => setMonth(({ y, m }) => { const n = m + d; return { y: y + Math.floor(n / 12), m: ((n % 12) + 12) % 12 }; });

  const today = rows.filter((b) => b.date === TODAY && b.status !== "CANCELLED");
  const atRisk = rows.filter((b) => b.risks.length > 0);
  const upcoming = rows.filter((b) => b.date >= TODAY && (b.status === "PENDING" || b.status === "CONFIRMED" || b.status === "IN_PROGRESS")).length;
  const selected = byDay[day] ?? [];

  return (
    <AdminPage>
      <PageHeader title="Bookings" description="Schedule monitoring across all providers. Spot unconfirmed or risky bookings early."
        actions={<div className="inline-flex rounded-xl bg-muted p-1">
          {([["calendar", CalendarDays, "Calendar"], ["table", List, "Table"]] as const).map(([v, Icon, l]) => (
            <button key={v} onClick={() => setView(v)} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold", view === v ? "bg-card shadow-sm" : "text-muted-foreground")}><Icon className="h-3.5 w-3.5" />{l}</button>
          ))}</div>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Today" value={today.length} icon={CalendarClock} hint="bookings scheduled" />
        <StatCard label="Upcoming" value={upcoming} icon={CalendarDays} tone="violet" />
        <StatCard label="At risk" value={atRisk.length} icon={AlertTriangle} tone="amber" hint="need attention" />
        <StatCard label="No-show flags" value={rows.filter((b) => b.noShowFlag).length} icon={UserX} tone="rose" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring/40">
          <option value="all">Status: All</option>{STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ")}</option>)}</select>
        <select value={provider} onChange={(e) => setProvider(e.target.value)} aria-label="Provider" className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring/40">
          <option value="all">Provider: All</option>{PROVIDERS.map((p) => <option key={p.id} value={p.id}>{getBusiness(p.businessId)?.name ?? p.name}</option>)}</select>
        <span className="text-xs text-muted-foreground">{rows.length} bookings</span>
      </div>

      {view === "calendar" ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm xl:col-span-2 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">{monthLabel}</h3>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="icon-sm" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => { setMonth({ y: 2026, m: 10 }); setDay(TODAY); }}>Today</Button>
                <Button variant="outline" size="icon-sm" onClick={() => shift(1)} aria-label="Next month"><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border text-xs">
              {WD.map((w) => <div key={w} className="bg-muted/50 py-2 text-center text-[11px] font-semibold uppercase text-muted-foreground">{w}</div>)}
              {cells.map((d, i) => {
                const list = d ? byDay[d] ?? [] : [];
                return (
                  <button key={i} disabled={!d} onClick={() => d && setDay(d)} className={cn("min-h-[84px] bg-card p-1.5 text-left align-top transition-colors hover:bg-accent/40 disabled:cursor-default disabled:bg-muted/20 sm:min-h-[96px]", d === day && "ring-2 ring-inset ring-primary")}>
                    {d && <>
                      <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold", d === TODAY && "bg-primary text-primary-foreground")}>{Number(d.slice(8))}</span>
                      <div className="mt-1 space-y-0.5">
                        {list.slice(0, 2).map((b) => <div key={b.id} className={cn("truncate rounded px-1 py-0.5 text-[10px] font-medium", CHIP[b.status])}>{b.number.replace("ORD-", "#")}</div>)}
                        {list.length > 2 && <div className="px-1 text-[10px] font-medium text-muted-foreground">+{list.length - 2} more</div>}
                      </div></>}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted-foreground">{STATUSES.map((s) => <span key={s} className="inline-flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded", CHIP[s])} />{s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ")}</span>)}</div>
          </section>

          <div className="space-y-6">
            <Panel title={day === TODAY ? "Today" : shortDate(day)} description={`${selected.length} booking${selected.length === 1 ? "" : "s"}`}>
              {selected.length === 0 ? <EmptyState icon={CalendarDays} title="No bookings on this day" /> : (
                <ul className="space-y-2">{selected.map((b) => <BookingRow key={b.id} b={b} />)}</ul>)}
            </Panel>
            <Panel title="At-risk bookings" description="Unconfirmed, no-show flags, repeated reschedules" action={<Badge variant="warning">{atRisk.length}</Badge>}>
              {atRisk.length === 0 ? <EmptyState icon={AlertTriangle} title="Nothing at risk" /> : <ul className="space-y-2">{atRisk.slice(0, 6).map((b) => <BookingRow key={b.id} b={b} showRisk />)}</ul>}
            </Panel>
          </div>
        </div>
      ) : (
        <DataTable rows={rows} columns={columns} rowHref={(b) => `/orders/${b.orderId}`} pageSize={10} searchPlaceholder="Search bookings…"
          searchText={(b) => `${b.number} ${getCustomer(b.customerId)?.name ?? ""} ${getProvider(b.providerId)?.name ?? ""} ${getService(b.serviceId)?.title ?? ""}`} />
      )}
    </AdminPage>
  );
}

function BookingRow({ b, showRisk }: { b: Booking; showRisk?: boolean }) {
  const c = getCustomer(b.customerId);
  return (
    <li>
      <Link href={`/orders/${b.orderId}`} className="block rounded-xl border border-border p-3 transition-colors hover:bg-accent/50">
        <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-primary">{b.number}</span><StatusBadge status={b.status} /></div>
        <p className="mt-1 line-clamp-1 text-xs font-medium">{getService(b.serviceId)?.title}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="h-3 w-3" />{shortDate(b.date)} · {b.slot} · {c?.name}</p>
        {showRisk && <div className="mt-1.5 flex flex-wrap gap-1">{b.risks.map((r) => <Badge key={r} variant="warning">{r.includes("Rescheduled") && <Repeat className="h-3 w-3" />}{r}</Badge>)}</div>}
      </Link>
    </li>
  );
}
