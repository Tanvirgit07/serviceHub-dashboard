"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, Clock, List, Repeat, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AdminPage, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { cn } from "@/lib/utils";
import { PROVIDERS, TODAY, getCustomer, getProvider, getService, getBusiness, type OrderStatus } from "@/data/adminData";
import { USE_BACKEND_ORDERS } from "@/lib/backend";
import BookingsLive from "./BookingsLive";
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
  { key: "no", header: "Order", sortable: true, value: (b) => b.number, render: (b) => <span className="whitespace-nowrap text-sm font-bold text-primary">{b.number}</span> },
  { key: "date", header: "Scheduled", sortable: true, value: (b) => b.date + b.slot, render: (b) => <div className="text-sm"><p className="font-semibold">{shortDate(b.date)}</p><p className="text-muted-foreground">{b.slot}</p></div> },
  { key: "customer", header: "Customer", render: (b) => { const c = getCustomer(b.customerId); return <PersonCell name={c?.name ?? "—"} avatar={c?.avatar} />; } },
  { key: "provider", header: "Provider", render: (b) => <span className="text-sm font-medium">{getBusiness(getProvider(b.providerId)?.businessId ?? "")?.name ?? getProvider(b.providerId)?.name}</span> },
  { key: "service", header: "Service", render: (b) => <span className="line-clamp-1 max-w-[200px] text-sm">{getService(b.serviceId)?.title}</span> },
  { key: "risk", header: "Risk", render: (b) => b.risks.length ? <div className="flex flex-wrap gap-1.5">{b.risks.map((r) => <Badge key={r} variant="warning" className="px-2.5 py-1 text-xs">{r}</Badge>)}</div> : <span className="text-sm text-muted-foreground">—</span> },
  { key: "status", header: "Status", align: "right", render: (b) => <div className="flex justify-end"><StatusBadge status={b.status} /></div> },
];

function BookingsDummy() {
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
        actions={<div className="inline-flex rounded-2xl border border-border/70 bg-card p-1 shadow-2xs">
          {([["calendar", CalendarDays, "Calendar"], ["table", List, "Table"]] as const).map(([v, Icon, l]) => (
            <button key={v} onClick={() => setView(v)} className={cn("inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all", view === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}><Icon className="h-4 w-4" />{l}</button>
          ))}</div>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Today" value={today.length} icon={CalendarClock} hint="bookings scheduled" />
        <StatCard label="Upcoming" value={upcoming} icon={CalendarDays} tone="violet" />
        <StatCard label="At risk" value={atRisk.length} icon={AlertTriangle} tone="amber" hint="need attention" />
        <StatCard label="No-show flags" value={rows.filter((b) => b.noShowFlag).length} icon={UserX} tone="rose" />
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Status" className="h-12 min-w-[180px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Status: All</SelectItem>
            {STATUSES.map((st) => <SelectItem key={st} value={st}>{st.charAt(0) + st.slice(1).toLowerCase().replace("_", " ")}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={provider} onValueChange={setProvider}>
          <SelectTrigger aria-label="Provider" className="h-12 min-w-[220px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Provider: All</SelectItem>
            {PROVIDERS.map((p) => <SelectItem key={p.id} value={p.id}>{getBusiness(p.businessId)?.name ?? p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground sm:ml-auto"><span className="font-bold text-foreground">{rows.length}</span> bookings</span>
      </div>

      {view === "calendar" ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-2xs sm:p-6 xl:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-extrabold tracking-tight">{monthLabel}</h3>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" className="h-10 rounded-xl px-4 font-semibold" onClick={() => { setMonth({ y: 2026, m: 10 }); setDay(TODAY); }}>Today</Button>
                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" onClick={() => shift(1)} aria-label="Next month"><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-2xl border border-border bg-border text-sm">
              {WD.map((w) => <div key={w} className="bg-muted/50 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">{w}</div>)}
              {cells.map((d, i) => {
                const list = d ? byDay[d] ?? [] : [];
                return (
                  <button key={i} disabled={!d} onClick={() => d && setDay(d)} className={cn("min-h-[92px] bg-card p-2 text-left align-top transition-colors hover:bg-accent/40 disabled:cursor-default disabled:bg-muted/20 sm:min-h-[112px]", d === day && "ring-2 ring-inset ring-primary")}>
                    {d && <>
                      <span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold", d === TODAY && "bg-primary text-primary-foreground")}>{Number(d.slice(8))}</span>
                      <div className="mt-1 space-y-0.5">
                        {list.slice(0, 2).map((b) => <div key={b.id} className={cn("truncate rounded-md px-1.5 py-0.5 text-xs font-semibold", CHIP[b.status])}>{b.number.replace("ORD-", "#")}</div>)}
                        {list.length > 2 && <div className="px-1 text-xs font-medium text-muted-foreground">+{list.length - 2} more</div>}
                      </div></>}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">{STATUSES.map((s) => <span key={s} className="inline-flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded", CHIP[s])} />{s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ")}</span>)}</div>
          </section>

          <div className="space-y-6">
            <Panel title={day === TODAY ? "Today" : shortDate(day)} description={`${selected.length} booking${selected.length === 1 ? "" : "s"}`}>
              {selected.length === 0 ? <EmptyState icon={CalendarDays} title="No bookings on this day" /> : (
                <ul className="space-y-3">{selected.map((b) => <BookingRow key={b.id} b={b} />)}</ul>)}
            </Panel>
            <Panel title="At-risk bookings" description="Unconfirmed, no-show flags, repeated reschedules" action={<Badge variant="warning">{atRisk.length}</Badge>}>
              {atRisk.length === 0 ? <EmptyState icon={AlertTriangle} title="Nothing at risk" /> : <ul className="space-y-3">{atRisk.slice(0, 6).map((b) => <BookingRow key={b.id} b={b} showRisk />)}</ul>}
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
      <Link href={`/orders/${b.orderId}`} className="block rounded-2xl border border-border/70 bg-background p-4 transition-all hover:border-primary/40 hover:shadow-sm">
        <div className="flex items-center justify-between gap-2"><span className="text-sm font-bold text-primary">{b.number}</span><StatusBadge status={b.status} /></div>
        <p className="mt-1.5 line-clamp-1 text-sm font-medium">{getService(b.serviceId)?.title}</p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{shortDate(b.date)} · {b.slot} · {c?.name}</p>
        {showRisk && <div className="mt-2 flex flex-wrap gap-1.5">{b.risks.map((r) => <Badge key={r} variant="warning" className="px-2.5 py-1 text-xs">{r.includes("Rescheduled") && <Repeat className="h-3 w-3" />}{r}</Badge>)}</div>}
      </Link>
    </li>
  );
}

export default function BookingsMonitor() {
  return USE_BACKEND_ORDERS ? <BookingsLive /> : <BookingsDummy />;
}
