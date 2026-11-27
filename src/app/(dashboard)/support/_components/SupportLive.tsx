"use client";

import { useState } from "react";
import { AlertTriangle, Inbox, Loader2, Search, UserX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPage, PageHeader, StatCard, StatusBadge } from "@/components/admin/ui";
import { LIMIT, ListState, Pager, card, th, useDebounced } from "../../_finance/parts";
import type { Priority, TicketStatus } from "@/features/support/api";
import { useAdminTickets } from "@/features/support/hooks";
import { timeAgo } from "@/features/notifications/meta";
import { useRouter } from "next/navigation";

export const PRIORITY_VARIANT = { LOW: "muted", MEDIUM: "info", HIGH: "warning", URGENT: "danger" } as const;
export const PriorityPill = ({ p }: { p: Priority }) => <Badge variant={PRIORITY_VARIANT[p]}>{p[0] + p.slice(1).toLowerCase()}</Badge>;
const TABS: ("all" | TicketStatus)[] = ["all", "OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];
const label = (s: string) => (s === "all" ? "All" : s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()));

/** Support inbox backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_SUPPORT=true). */
export default function SupportLive() {
  const router = useRouter();
  const [tab, setTab] = useState<"all" | TicketStatus>("all");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("all");
  const [who, setWho] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [overdue, setOverdue] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const dSearch = useDebounced(search);
  const q = useAdminTickets({
    page, limit: LIMIT, sort, search: dSearch.trim() || undefined, status: tab === "all" ? undefined : tab, priority: priority === "all" ? undefined : priority,
    requesterRole: who === "all" ? undefined : who, assignee: assignee === "all" ? undefined : assignee, overdue: overdue || undefined,
  });
  const rows = q.data?.data ?? [];
  const c = q.data?.meta?.counts ?? {};
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const open = (c.OPEN ?? 0) + (c.IN_REVIEW ?? 0);

  return (
    <AdminPage>
      <PageHeader title="Support tickets" description="Requests from customers and providers waiting for the support team." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Open tickets" value={open} icon={Inbox} tone="amber" hint={`${c.unassigned ?? 0} unassigned · ${c.mine ?? 0} assigned to you`} />
        <StatCard label="Past their SLA" value={c.overdue ?? 0} icon={AlertTriangle} tone="rose" hint="no first reply yet" />
        <StatCard label="Unassigned" value={c.unassigned ?? 0} icon={UserX} hint="nobody owns these yet" />
      </div>

      <Tabs value={tab} onChange={(v) => reset(setTab)(v as typeof tab)} items={TABS.map((s) => ({ value: s, label: label(s), count: s === "all" ? c.all ?? 0 : c[s] ?? 0 }))} />
      <div className={card}>
        <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search ticket, subject, requester…" aria-label="Search" className="h-12 rounded-xl bg-muted/30 pl-11 text-sm" />
          </div>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <Select value={who} onValueChange={reset(setWho)}><SelectTrigger aria-label="Requester" className="h-12 w-[150px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Everyone</SelectItem><SelectItem value="CUSTOMER">Customers</SelectItem><SelectItem value="PROVIDER">Providers</SelectItem></SelectContent></Select>
            <Select value={priority} onValueChange={reset(setPriority)}><SelectTrigger aria-label="Priority" className="h-12 w-[140px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any priority</SelectItem>{["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <SelectItem key={p} value={p}>{label(p)}</SelectItem>)}</SelectContent></Select>
            <Select value={assignee} onValueChange={reset(setAssignee)}><SelectTrigger aria-label="Assignee" className="h-12 w-[150px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Anyone</SelectItem><SelectItem value="me">Assigned to me</SelectItem><SelectItem value="unassigned">Unassigned</SelectItem></SelectContent></Select>
            <Select value={sort} onValueChange={reset(setSort)}><SelectTrigger aria-label="Sort" className="h-12 w-[150px] rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="newest">Newest</SelectItem><SelectItem value="oldest">Oldest</SelectItem><SelectItem value="priority">Priority</SelectItem><SelectItem value="sla">SLA due first</SelectItem></SelectContent></Select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overdue} onChange={(e) => reset(setOverdue)(e.target.checked)} />Past SLA only</label>
            {q.isFetching && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
        </div>
        <ListState q={q} rows={rows.length} noun="tickets">
          <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
            <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Ticket</th><th className={th}>Requester</th><th className={th}>Category</th><th className={th}>Priority</th><th className={th}>Assignee</th><th className={th}>Status</th><th className={`${th} text-right`}>Updated</th></tr></thead>
            <tbody>{rows.map((t) => (
              <tr key={t.id} onClick={() => router.push(`/support/${t.number}`)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                <td className="px-5 py-4"><div className="max-w-[300px]"><p className="font-semibold">{t.number}{t.overdue && <span className="ml-2 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">SLA</span>}{t.awaitingStaff && t.status !== "CLOSED" && <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-600">awaiting reply</span>}</p><p className="line-clamp-1 text-sm text-muted-foreground">{t.subject}</p></div></td>
                <td className="px-5 py-4"><p className="text-sm font-semibold">{t.requester.name}</p><p className="text-xs text-muted-foreground">{t.requesterRole === "CUSTOMER" ? "Customer" : "Provider"}</p></td>
                <td className="px-5 py-4"><Badge variant="outline">{t.category}</Badge></td>
                <td className="px-5 py-4"><PriorityPill p={t.priority} /></td>
                <td className="px-5 py-4">{t.assignee ? <span className="text-sm">{t.assignee.name}</span> : <span className="text-sm font-semibold text-amber-600">Unassigned</span>}</td>
                <td className="px-5 py-4"><StatusBadge status={t.status} /></td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-sm text-muted-foreground">{timeAgo(t.lastMessageAt)}</td>
              </tr>))}</tbody></table></div>
        </ListState>
        <Pager meta={q.data?.meta} page={page} onPage={setPage} />
      </div>
    </AdminPage>
  );
}
