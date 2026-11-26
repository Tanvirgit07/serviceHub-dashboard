"use client";

import { CheckCircle2, Inbox, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminPage, PageHeader, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { TICKETS, type Ticket } from "@/data/supportData";
import { ADMIN_AGENTS } from "@/data/a3Rng";
import { TODAY } from "@/data/adminData";

export function PriorityPill({ p }: { p: Ticket["priority"] }) {
  const v = { LOW: "muted", MEDIUM: "info", HIGH: "warning", URGENT: "danger" } as const;
  return <Badge variant={v[p]}>{p[0] + p.slice(1).toLowerCase()}</Badge>;
}

export default function SupportInbox() {
  const open = TICKETS.filter((t) => t.status === "OPEN" || t.status === "IN_REVIEW").length;
  const avg = Math.round(TICKETS.reduce((s, t) => s + t.firstResponseMins, 0) / TICKETS.length);
  const today = TICKETS.filter((t) => t.status === "RESOLVED" && t.updatedAt === TODAY).length;

  const columns: Column<Ticket>[] = [
    { key: "id", header: "Ticket", sortable: true, value: (t) => t.id, render: (t) => <div className="max-w-[280px]"><p className="font-semibold">{t.id}</p><p className="line-clamp-1 text-sm text-muted-foreground">{t.subject}</p></div> },
    { key: "requester", header: "Requester", render: (t) => <div><p className="text-sm font-semibold">{t.requesterName}</p><p className="text-xs text-muted-foreground">{t.requesterType}</p></div> },
    { key: "category", header: "Category", sortable: true, value: (t) => t.category, render: (t) => <Badge variant="outline">{t.category}</Badge> },
    { key: "priority", header: "Priority", sortable: true, value: (t) => ["LOW", "MEDIUM", "HIGH", "URGENT"].indexOf(t.priority), render: (t) => <PriorityPill p={t.priority} /> },
    { key: "assignee", header: "Assignee", render: (t) => (t.assignee ? <span className="text-sm">{t.assignee}</span> : <span className="text-sm font-semibold text-amber-600">Unassigned</span>) },
    { key: "status", header: "Status", sortable: true, value: (t) => t.status, render: (t) => <StatusBadge status={t.status} /> },
    { key: "updated", header: "Updated", align: "right", sortable: true, value: (t) => t.updatedAt, render: (t) => <span className="whitespace-nowrap text-sm text-muted-foreground">{shortDate(t.updatedAt)}</span> },
  ];

  return (
    <AdminPage>
      <PageHeader title="Support tickets" description="Requests from customers and providers waiting for the support team." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Open tickets" value={open} icon={Inbox} tone="amber" hint={`${TICKETS.filter((t) => !t.assignee).length} unassigned`} />
        <StatCard label="Avg first response" value={`${avg} min`} icon={Timer} hint="target: under 60 min" />
        <StatCard label="Resolved today" value={today} icon={CheckCircle2} tone="emerald" hint={`${TICKETS.filter((t) => t.status === "RESOLVED" || t.status === "CLOSED").length} resolved in total`} />
      </div>
      <DataTable rows={TICKETS} columns={columns} pageSize={8} rowHref={(t) => `/support/${t.id}`} searchPlaceholder="Search ticket, subject, requester…" searchText={(t) => `${t.id} ${t.subject} ${t.requesterName} ${t.category}`}
        filters={[
          { key: "type", label: "Requester", get: (t) => t.requesterType, options: [{ value: "Customer", label: "Customer" }, { value: "Provider", label: "Provider" }] },
          { key: "priority", label: "Priority", get: (t) => t.priority, options: ["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => ({ value: p, label: p[0] + p.slice(1).toLowerCase() })) },
          { key: "status", label: "Status", get: (t) => t.status, options: ["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"].map((s) => ({ value: s, label: s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) })) },
          { key: "assignee", label: "Assignee", get: (t) => t.assignee ?? "unassigned", options: [{ value: "unassigned", label: "Unassigned" }, ...ADMIN_AGENTS.map((a) => ({ value: a, label: a }))] },
        ]} />
    </AdminPage>
  );
}
