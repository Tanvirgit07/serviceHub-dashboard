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
  if (q.isLoading) return <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading changes…</div>;
  if (q.isError || !q.data) return <p className="py-4 text-sm text-muted-foreground">Could not load the change details.</p>;
  return (
    <div className="space-y-3">
      <Diff before={q.data.before} after={q.data.after} />
      {q.data.metadata && <pre className="overflow-x-auto rounded-2xl bg-muted/50 p-4 font-mono text-xs">{JSON.stringify(q.data.metadata, null, 2)}</pre>}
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
  if (q.isLoading) return <AdminPage>{header}<div className="flex items-center justify-center gap-3 py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" />Loading audit logs…</div></AdminPage>;
  if (q.isError) {
    return (
      <AdminPage>
        {header}
        <EmptyState icon={Ban} title="Could not load audit logs" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }
  return <AuditLogsView all={all} now={Date.now()} onExport={exportCsv} renderDiff={(r) => <LiveDiff id={r.id} />} />;
}
