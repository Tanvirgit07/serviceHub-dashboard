"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { Ban, Loader2, RefreshCw } from "lucide-react";
import { AdminPage, EmptyState, PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { auditApi } from "@/features/audit/api";
import { toAuditLog } from "@/features/audit/adapter";
import { useAuditDetail, useAuditLogs } from "@/features/audit/hooks";
import { errorMessage } from "@/features/customers/hooks";
import { AuditLogsView, Diff } from "./AuditLogs";

/** before/after are only on the detail endpoint, so the dialog loads them on demand. */
function LiveDiff({ id }: { id: string }) {
  const q = useAuditDetail(id);
  if (q.isLoading) return (
    <div className="space-y-3 py-2">
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 animate-pulse rounded-md bg-muted/60" />
        <div className="h-24 animate-pulse rounded-md bg-muted/60" />
      </div>
      <div className="h-20 w-full animate-pulse rounded-md bg-muted/40" />
    </div>
  );
  if (q.isError || !q.data) return <p className="py-4 text-sm text-muted-foreground">Could not load the change details.</p>;
  return (
    <div className="space-y-3">
      <Diff before={q.data.before} after={q.data.after} />
      {q.data.metadata && <pre className="overflow-x-auto rounded-md bg-muted/50 p-4 font-mono text-xs">{JSON.stringify(q.data.metadata, null, 2)}</pre>}
    </div>
  );
}

/** Audit logs backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_AUDIT=true). */
export default function AuditLogsLive() {
  const q = useAuditLogs();
  const all = useMemo(() => (q.data ?? []).map(toAuditLog), [q.data]);

  const exportCsv = async () => {
    try {
      const csv = await auditApi.exportCsv();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "audit-logs.csv"; a.click();
      toast.success("Audit log export downloaded");
    } catch (e) { toast.error(errorMessage(e)); }
  };

  const header = <PageHeader title="Audit logs" description="A tamper-evident record of administrator activity." />;
  if (q.isLoading) return (
    <AdminPage>
      {header}
      <div className="rounded-md border bg-card p-4 space-y-3">
        <div className="flex gap-3">
          <div className="h-10 flex-1 animate-pulse rounded-md bg-muted" />
          <div className="h-10 w-36 animate-pulse rounded-md bg-muted" />
          <div className="h-10 w-32 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="divide-y">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-3.5 gap-4">
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              <div className="h-4 w-48 animate-pulse rounded bg-muted/60" />
              <div className="h-4 w-24 animate-pulse rounded bg-muted/60" />
            </div>
          ))}
        </div>
      </div>
    </AdminPage>
  );
  if (q.isError) {
    return (
      <AdminPage>
        {header}
        <EmptyState icon={Ban} title="Could not load audit logs" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }
  return <AuditLogsView all={all} now={Date.now()} onExport={exportCsv} renderDiff={(r) => <LiveDiff id={r.id} />} />;
}
