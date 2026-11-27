"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Scale, Search, UserX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPage, PageHeader, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { LIMIT, ListState, Pager, card, th, useDebounced } from "../../_finance/parts";
import { PriorityPill } from "../../support/_components/SupportLive";
import { useAdminDisputes } from "@/features/support/hooks";
import { timeAgo } from "@/features/notifications/meta";

const TABS = ["all", "OPEN", "UNDER_REVIEW", "ESCALATED", "RESOLVED"] as const;
const label = (s: string) => (s === "all" ? "All" : s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()));
const REASONS = [["LATE_ARRIVAL", "Late arrival"], ["POOR_QUALITY", "Poor quality"], ["NO_SHOW", "No-show"], ["OVERCHARGE", "Overcharge"], ["DAMAGE", "Damage"], ["OTHER", "Other"]];

/** Disputes queue backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_SUPPORT=true). */
export default function DisputesLive() {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("all");
  const [reason, setReason] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [overdue, setOverdue] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const dSearch = useDebounced(search);
  const q = useAdminDisputes({
    page, limit: LIMIT, sort, search: dSearch.trim() || undefined, status: tab === "all" ? undefined : tab, priority: priority === "all" ? undefined : priority,
    reason: reason === "all" ? undefined : reason, assignee: assignee === "all" ? undefined : assignee, overdue: overdue || undefined,
  });
  const rows = q.data?.data ?? [];
  const c = q.data?.meta?.counts ?? {};
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return (
    <AdminPage>
      <PageHeader title="Disputes & complaints" description="Order problems raised by customers and providers. Both sides can add their version and evidence." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Needs a decision" value={(c.OPEN ?? 0) + (c.UNDER_REVIEW ?? 0) + (c.ESCALATED ?? 0)} icon={Scale} tone="amber" hint={`${c.ESCALATED ?? 0} escalated`} />
        <StatCard label="Past their SLA" value={c.overdue ?? 0} icon={AlertTriangle} tone="rose" hint="decision overdue" />
        <StatCard label="Unassigned" value={c.unassigned ?? 0} icon={UserX} hint="nobody owns these yet" />
      </div>
      <Tabs value={tab} onChange={(v) => reset(setTab)(v as typeof tab)} items={TABS.map((s) => ({ value: s, label: label(s), count: s === "all" ? c.all ?? 0 : c[s] ?? 0 }))} />
      <div className={card}>
        <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search dispute, order, customer, provider…" aria-label="Search" className="h-12 rounded-xl bg-muted/30 pl-11 text-sm" />
          </div>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <Select value={reason} onValueChange={reset(setReason)}><SelectTrigger aria-label="Reason" className="h-12 w-[160px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any reason</SelectItem>{REASONS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select>
            <Select value={priority} onValueChange={reset(setPriority)}><SelectTrigger aria-label="Priority" className="h-12 w-[140px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any priority</SelectItem>{["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <SelectItem key={p} value={p}>{label(p)}</SelectItem>)}</SelectContent></Select>
            <Select value={assignee} onValueChange={reset(setAssignee)}><SelectTrigger aria-label="Assignee" className="h-12 w-[150px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Anyone</SelectItem><SelectItem value="me">Assigned to me</SelectItem><SelectItem value="unassigned">Unassigned</SelectItem></SelectContent></Select>
            <Select value={sort} onValueChange={reset(setSort)}><SelectTrigger aria-label="Sort" className="h-12 w-[150px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="newest">Newest</SelectItem><SelectItem value="oldest">Oldest</SelectItem><SelectItem value="sla">SLA due first</SelectItem><SelectItem value="amount">Highest amount</SelectItem></SelectContent></Select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overdue} onChange={(e) => reset(setOverdue)(e.target.checked)} />Past SLA only</label>
            {q.isFetching && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
        </div>
        <ListState q={q} rows={rows.length} noun="disputes">
          <div className="overflow-x-auto"><table className="w-full min-w-[940px] text-left text-sm">
            <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Dispute</th><th className={th}>Parties</th><th className={th}>Reason</th><th className={th}>Priority</th><th className={`${th} text-right`}>Amount</th><th className={th}>Assignee</th><th className={th}>Status</th><th className={`${th} text-right`}>Opened</th></tr></thead>
            <tbody>{rows.map((d) => (
              <tr key={d.id} onClick={() => router.push(`/disputes/${d.id}`)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                <td className="px-5 py-4"><p className="font-semibold">{d.number}{d.overdue && <span className="ml-2 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">SLA</span>}</p><p className="text-xs text-muted-foreground">Order {d.order.number}</p></td>
                <td className="px-5 py-4"><p className="text-sm font-semibold">{d.customer.name}</p><p className="text-xs text-muted-foreground">vs {d.provider.name}</p></td>
                <td className="px-5 py-4"><Badge variant="outline">{d.reasonLabel}</Badge></td>
                <td className="px-5 py-4"><PriorityPill p={d.priority} /></td>
                <td className="px-5 py-4 text-right font-semibold">{money(d.amount)}</td>
                <td className="px-5 py-4">{d.assignee ? <span className="text-sm">{d.assignee.name}</span> : <span className="text-sm font-semibold text-amber-600">Unassigned</span>}</td>
                <td className="px-5 py-4"><StatusBadge status={d.status} /></td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-sm text-muted-foreground">{timeAgo(d.createdAt)}</td>
              </tr>))}</tbody></table></div>
        </ListState>
        <Pager meta={q.data?.meta} page={page} onPage={setPage} />
      </div>
    </AdminPage>
  );
}
