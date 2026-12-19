"use client";

import { useState } from "react";
import { BarChart3, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminPage, EmptyState, PageHeader, Panel, StatCard } from "@/components/admin/ui";
import { AreaTrend, BarCompare } from "@/components/admin/charts";
import { cn } from "@/lib/utils";
import { analyticsApi, RANGE_ITEMS, REPORT_TABS, type Range, type Report, type ReportType } from "@/features/analytics/api";
import { useReport } from "@/features/analytics/hooks";
import { ApiError } from "@/lib/apiClient";
import { Pills } from "../../_components/kit-a";
import { formatMoney, type CurrencyCode } from "@/lib/currency";

const cell = (v: string | number | undefined, type: Report["columns"][number]["type"], cur: string) => {
  if (v === undefined || v === "") return "—";
  if (type === "money") return formatMoney(Number(v), { minimumFractionDigits: 2, maximumFractionDigits: 2, fromCurrency: cur as CurrencyCode });
  if (type === "percent") return `${v}%`;
  if (type === "number") return Number(v).toLocaleString("en-US");
  return String(v);
};
const LABEL: Record<string, string> = {
  orders: "Orders", gmv: "Gross bookings", commission: "Commission & fees", subscriptions: "Subscriptions", refunds: "Refunds paid", platformRevenue: "Platform revenue", created: "Orders placed", completed: "Completed",
  cancelled: "Cancelled", noShow: "No-shows", completionRate: "Completion rate", providers: "Providers", categories: "Categories", viewToBooking: "View → booking", bookingCompletion: "Booking → completed",
};
const isMoney = (k: string) => ["gmv", "commission", "subscriptions", "refunds", "platformRevenue"].includes(k);
const isPct = (k: string) => ["completionRate", "viewToBooking", "bookingCompletion"].includes(k);

/** Reports computed from the real data (NEXT_PUBLIC_ADMIN_BACKEND_ANALYTICS=true); every report downloads as CSV. */
export default function ReportsLive() {
  const [range, setRange] = useState<Range>("30d");
  const [type, setType] = useState<ReportType>("revenue");
  const q = useReport(type, range);
  const r = q.data;
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const csv = await analyticsApi.reportCsv(type, range);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `report-${type}-${range}.csv`; a.click();
      toast.success("Report downloaded");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Download failed"); }
    finally { setBusy(false); }
  };
  const forbidden = q.error instanceof ApiError && q.error.status === 403;
  const tab = REPORT_TABS.find((t) => t.value === type)!;
  const chartable = r && (r.type === "revenue" || r.type === "orders");

  return (
    <AdminPage>
      <PageHeader title="Analytics & Reports" description="Real numbers from orders, payments and subscriptions — download any report as CSV."
        actions={<><Pills value={range} onChange={(v) => setRange(v as Range)} items={RANGE_ITEMS} /><Button className="h-11 gap-2 rounded-md" variant="outline" disabled={busy || !r} onClick={download}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download CSV</Button></>} />

      <div className="flex flex-wrap gap-1.5 rounded-md bg-muted p-1.5">
        {REPORT_TABS.map((t) => <button key={t.value} type="button" onClick={() => setType(t.value)} className={cn("rounded-md px-4 py-2 text-sm font-semibold transition-all", type === t.value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>{t.label}</button>)}
      </div>
      <p className="-mt-2 text-sm text-muted-foreground">{tab.desc} · {r?.label ?? RANGE_ITEMS.find((i) => i.value === range)?.label}</p>

      {q.isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-lg border bg-card p-5 space-y-3">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-7 w-32 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
          <div className="rounded-lg border bg-card p-6 space-y-4">
            <div className="h-5 w-40 animate-pulse rounded bg-muted" />
            <div className="h-64 w-full animate-pulse rounded-md bg-muted/50" />
          </div>
        </div>
      )
        : forbidden ? <EmptyState icon={BarChart3} title="No access" description="Your role does not include the Reports module." />
        : q.isError || !r ? <EmptyState icon={BarChart3} title="Couldn't build this report" description={(q.error as Error | null)?.message ?? "Please try again."} />
        : (
        <div className={cn("space-y-6 transition-opacity", q.isFetching && "opacity-60")}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(r.summary).map(([k, v]) => <StatCard key={k} label={LABEL[k] ?? k} value={isMoney(k) ? cell(v, "money", r.currency) : isPct(k) ? `${v}%` : Number(v).toLocaleString("en-US")} icon={BarChart3} />)}
          </div>
          {chartable && (
            <Panel title={r.type === "revenue" ? "Revenue by period" : "Orders by period"}>
              {r.type === "revenue"
                ? <AreaTrend data={r.rows.map((x) => ({ label: String(x.period), gmv: Number(x.gmv), revenue: Number(x.platformRevenue) }))} money series={[{ key: "gmv", label: "Gross bookings" }, { key: "revenue", label: "Platform revenue", color: "#10b981" }]} height={260} />
                : <BarCompare data={r.rows.map((x) => ({ label: String(x.period), placed: Number(x.created), completed: Number(x.completed), cancelled: Number(x.cancelled) }))} series={[{ key: "placed", label: "Placed" }, { key: "completed", label: "Completed", color: "#10b981" }, { key: "cancelled", label: "Cancelled", color: "#f43f5e" }]} height={260} />}
            </Panel>)}
          <Panel title={r.title} description={`Generated ${new Date(r.generatedAt).toLocaleString()}`} bodyClassName="p-0">
            {r.rows.length === 0 ? <p className="p-10 text-center text-sm text-muted-foreground">No data in this period.</p> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
                <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">{r.columns.map((c) => <th key={c.key} className={cn("px-5 py-4 font-semibold", c.type !== "text" && "text-right")}>{c.label}</th>)}</tr></thead>
                <tbody>{r.rows.map((row, i) => <tr key={i} className="border-b border-border/50 last:border-0 hover:bg-muted/30">{r.columns.map((c) => <td key={c.key} className={cn("px-5 py-3.5", c.type === "text" ? "font-medium" : "text-right tabular-nums")}>{cell(row[c.key], c.type, r.currency)}</td>)}</tr>)}</tbody></table></div>)}
          </Panel>
        </div>)}
    </AdminPage>
  );
}
