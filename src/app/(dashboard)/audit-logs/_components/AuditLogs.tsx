"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, ExternalLink, Globe, Monitor, ScrollText, ShieldAlert, Users } from "lucide-react";
import { AdminPage, PageHeader, PersonCell, StatCard } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AUDIT_LOGS, type AuditCategory, type AuditLog } from "@/data/auditData";
import { fmtDateTime } from "@/data/format";

const TONE: Record<AuditCategory, BadgeVariant> = { User: "info", Business: "purple", Service: "success", Order: "warning", Finance: "success", Settings: "muted", Auth: "danger" };
const NOW = new Date("2026-11-26T10:00:00Z").getTime();

function Diff({ before, after }: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }) {
  const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]));
  const box = "overflow-x-auto rounded-xl border p-3 font-mono text-[11px] leading-relaxed";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div><p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Before</p>
        <pre className={`${box} border-rose-500/20 bg-rose-500/5`}>{before ? "{\n" + keys.filter((k) => k in before).map((k) => `  "${k}": ${JSON.stringify(before[k])}`).join(",\n") + "\n}" : "—"}</pre></div>
      <div><p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">After</p>
        <pre className={`${box} border-emerald-500/20 bg-emerald-500/5`}>{after ? "{\n" + keys.filter((k) => k in after).map((k) => `  "${k}": ${JSON.stringify(after[k])}`).join(",\n") + "\n}" : "—"}</pre></div>
    </div>
  );
}

export default function AuditLogs() {
  const [range, setRange] = useState("all");
  const [open, setOpen] = useState<AuditLog | null>(null);

  const rows = useMemo(() => {
    if (range === "all") return AUDIT_LOGS;
    const days = Number(range);
    return AUDIT_LOGS.filter((l) => (NOW - new Date(l.timestamp).getTime()) / 86400000 <= days);
  }, [range]);

  const actors = Array.from(new Set(AUDIT_LOGS.map((l) => l.actor)));
  const actions = Array.from(new Set(AUDIT_LOGS.map((l) => l.action)));

  const columns: Column<AuditLog>[] = [
    { key: "time", header: "Time", sortable: true, value: (r) => r.timestamp, render: (r) => <span className="whitespace-nowrap text-muted-foreground">{fmtDateTime(r.timestamp)}</span> },
    { key: "actor", header: "Actor", sortable: true, value: (r) => r.actor, render: (r) => <PersonCell name={r.actor} /> },
    { key: "action", header: "Action", render: (r) => <div className="flex flex-col gap-1"><span className="font-medium">{r.action}</span><Badge variant={TONE[r.category]} className="w-fit">{r.category}</Badge></div> },
    { key: "entity", header: "Entity", render: (r) => (
      <div className="min-w-0"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">{r.entityType}</p>
        {r.entityHref ? <Link href={r.entityHref} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">{r.entityLabel}<ExternalLink className="h-3 w-3" /></Link> : <p className="text-sm font-medium">{r.entityLabel}</p>}</div>) },
    { key: "ip", header: "IP / device", className: "hidden xl:table-cell", render: (r) => <div className="text-xs text-muted-foreground"><p className="flex items-center gap-1"><Globe className="h-3 w-3" />{r.ip}</p><p className="flex items-center gap-1"><Monitor className="h-3 w-3" />{r.device}</p></div> },
  ];
  const filters: FilterDef<AuditLog>[] = [
    { key: "action", label: "Action", get: (r) => r.action, options: actions.map((a) => ({ value: a, label: a })) },
    { key: "actor", label: "Actor", get: (r) => r.actor, options: actors.map((a) => ({ value: a, label: a })) },
    { key: "category", label: "Category", get: (r) => r.category, options: (["User", "Business", "Service", "Order", "Finance", "Settings", "Auth"] as const).map((c) => ({ value: c, label: c })) },
  ];

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = ["Timestamp,Actor,Action,Category,Entity,IP,Device,Before,After", ...rows.map((r) => [r.timestamp, r.actor, r.action, r.category, `${r.entityType}: ${r.entityLabel}`, r.ip, r.device, JSON.stringify(r.before), JSON.stringify(r.after)].map(esc).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "audit-logs.csv"; a.click();
    toast.success(`Exported ${rows.length} log entries`);
  };

  return (
    <AdminPage>
      <PageHeader title="Audit logs" description="A tamper-evident record of administrator activity." actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Events in range" value={rows.length} icon={ScrollText} />
        <StatCard label="Active admins" value={new Set(rows.map((r) => r.actorId)).size} icon={Users} tone="violet" />
        <StatCard label="Security events" value={rows.filter((r) => r.category === "Auth").length} icon={ShieldAlert} tone="rose" />
      </div>
      <DataTable rows={rows} columns={columns} filters={filters} pageSize={10} onRowClick={setOpen} searchPlaceholder="Search actor, action or entity…" searchText={(r) => `${r.actor} ${r.action} ${r.entityLabel} ${r.ip}`}
        toolbar={<select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range" className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring/40"><option value="all">Date: All time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>} />

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-2xl">
          {open && (<>
            <DialogHeader><DialogTitle>{open.action}</DialogTitle><DialogDescription>{open.actor} · {fmtDateTime(open.timestamp)} · {open.ip} · {open.device}</DialogDescription></DialogHeader>
            <div className="space-y-4">
              <div className="rounded-xl bg-muted/50 p-3 text-sm"><span className="text-muted-foreground">{open.entityType}: </span>{open.entityHref ? <Link href={open.entityHref} className="font-semibold text-primary hover:underline">{open.entityLabel}</Link> : <span className="font-semibold">{open.entityLabel}</span>}<span className="ml-2 text-xs text-muted-foreground">({open.entityId})</span></div>
              <Diff before={open.before} after={open.after} />
            </div>
          </>)}
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
