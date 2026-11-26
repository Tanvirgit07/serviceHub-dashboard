"use client";

import Link from "next/link";
import { AlertOctagon, CheckCircle2, Clock, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminPage, PageHeader, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { DISPUTES, type Dispute } from "@/data/disputesData";
import { getCustomer, getOrder, getProvider } from "@/data/adminData";
import { PriorityBadge, slaState } from "./shared";

const orderOf = (d: Dispute) => getOrder(d.orderId);

export default function DisputesList() {
  const open = DISPUTES.filter((d) => d.status === "OPEN").length;
  const review = DISPUTES.filter((d) => d.status === "UNDER_REVIEW").length;
  const esc = DISPUTES.filter((d) => d.status === "ESCALATED").length;
  const resolved = DISPUTES.filter((d) => d.status === "RESOLVED" || d.status === "CLOSED").length;

  const columns: Column<Dispute>[] = [
    { key: "id", header: "Dispute", sortable: true, value: (d) => d.id, render: (d) => <div><p className="font-semibold">{d.id}</p><Link href={`/orders/${d.orderId}`} onClick={(e) => e.stopPropagation()} className="text-[11px] text-primary hover:underline">{orderOf(d)?.number}</Link></div> },
    { key: "type", header: "Type", sortable: true, value: (d) => d.type, render: (d) => <Badge variant="outline">{d.type}</Badge> },
    { key: "customer", header: "Customer", render: (d) => <PersonCell name={getCustomer(orderOf(d)?.customerId ?? "")?.name ?? "—"} avatar={getCustomer(orderOf(d)?.customerId ?? "")?.avatar} /> },
    { key: "provider", header: "Provider", render: (d) => <span className="text-xs">{getProvider(orderOf(d)?.providerId ?? "")?.name}</span> },
    { key: "amount", header: "Amount", align: "right", sortable: true, value: (d) => d.amount, render: (d) => <span className="font-semibold">{money(d.amount)}</span> },
    { key: "priority", header: "Priority", sortable: true, value: (d) => ["LOW", "MEDIUM", "HIGH", "URGENT"].indexOf(d.priority), render: (d) => <PriorityBadge priority={d.priority} /> },
    { key: "sla", header: "SLA", render: (d) => { const s = slaState(d); return <span className={`text-xs font-semibold ${s.overdue ? "text-rose-600" : s.done ? "text-emerald-600" : "text-muted-foreground"}`}>{s.label}</span>; } },
    { key: "status", header: "Status", sortable: true, value: (d) => d.status, render: (d) => <StatusBadge status={d.status} /> },
    { key: "opened", header: "Opened", sortable: true, value: (d) => d.openedAt, render: (d) => <span className="text-xs text-muted-foreground">{shortDate(d.openedAt)}</span> },
  ];

  return (
    <AdminPage>
      <PageHeader title="Disputes & Complaints" description="Resolve conflicts between customers and providers fairly and on time." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open" value={open} icon={Scale} tone="amber" hint="need first response" />
        <StatCard label="Under review" value={review} icon={Clock} hint="being investigated" />
        <StatCard label="Escalated" value={esc} icon={AlertOctagon} tone="violet" hint="senior admin" />
        <StatCard label="Resolved / closed" value={resolved} icon={CheckCircle2} tone="emerald" />
      </div>
      <DataTable rows={DISPUTES} columns={columns} pageSize={8} rowHref={(d) => `/disputes/${d.id}`} searchPlaceholder="Search dispute, order, customer…"
        searchText={(d) => `${d.id} ${orderOf(d)?.number} ${d.type} ${getCustomer(orderOf(d)?.customerId ?? "")?.name} ${getProvider(orderOf(d)?.providerId ?? "")?.name}`}
        filters={[
          { key: "type", label: "Type", get: (d) => d.type, options: ["Late arrival", "Poor quality", "No-show", "Overcharge", "Damage"].map((t) => ({ value: t, label: t })) },
          { key: "status", label: "Status", get: (d) => d.status, options: ["OPEN", "UNDER_REVIEW", "ESCALATED", "RESOLVED", "CLOSED"].map((s) => ({ value: s, label: s.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) })) },
          { key: "priority", label: "Priority", get: (d) => d.priority, options: ["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => ({ value: p, label: p[0] + p.slice(1).toLowerCase() })) },
        ]} />
    </AdminPage>
  );
}
