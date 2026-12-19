"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, CheckCircle2, Clock, FileText, Loader2, RefreshCcw, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, EmptyState, PageHeader, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { businessesApi, type ApiVerification } from "@/features/businesses/api";
import { DOC_LABEL, daysSince, formatBytes, toApiStatus, toUiStatus, type UiVerificationStatus } from "@/features/businesses/adapter";
import { useBusinessDecision, useVerifications } from "@/features/businesses/hooks";
import { errorMessage } from "@/features/customers/hooks";
import DecisionDialog from "../../businesses/_components/DecisionDialog";

type Tab = Exclude<UiVerificationStatus, "SUSPENDED">;

function SlaBadge({ days }: { days: number }) {
  const v = days >= 3 ? "danger" : days >= 2 ? "warning" : "success";
  return <Badge variant={v}><Clock className="h-3 w-3" />{days === 0 ? "Today" : `${days}d waiting`}</Badge>;
}

/** Verification queue backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_BUSINESSES=true). */
export default function VerificationLive() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("PENDING");
  const q = useVerifications(toApiStatus(tab));
  const pendingQ = useVerifications("PENDING");
  const decide = useBusinessDecision();
  const [selected, setSelected] = useState<string[]>([]);
  const [tableKey, setTableKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [action, setAction] = useState<"verify" | "reject" | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const rows = useMemo(() => q.data?.rows ?? [], [q.data]);
  const counts = q.data?.counts ?? pendingQ.data?.counts ?? {};
  const current = rows.find((r) => r.id === openId) ?? null;
  const resubmissions = (pendingQ.data?.rows ?? []).filter((r) => r.attempt > 1).length;

  const header = <PageHeader title="Verification requests" description="Review business documents and decide who can sell on the marketplace." />;
  if (q.isLoading && !q.data) {
    return (
      <AdminPage>
        {header}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="h-14 animate-pulse rounded-md border border-border/80 bg-card" />
        <div className="h-80 animate-pulse rounded-md border border-border/80 bg-card" />
      </AdminPage>
    );
  }
  if (q.isError) {
    return (
      <AdminPage>{header}
        <EmptyState icon={Ban} title="Could not load verification requests" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const close = () => { setOpenId(null); setAction(null); };

  const bulkApprove = async () => {
    setBulkBusy(true);
    const results = await Promise.allSettled(selected.map((id) => businessesApi.decide(id, "verify")));
    const ok = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
    qc.invalidateQueries({ queryKey: ["admin", "businesses"] });
    qc.invalidateQueries({ queryKey: ["admin", "verifications"] });
    qc.invalidateQueries({ queryKey: ["admin", "audit"] });
    if (ok) toast.success(`${ok} request${ok > 1 ? "s" : ""} approved`);
    if (failed) toast.error(`${results.length - ok} failed: ${errorMessage(failed.reason)}`);
    setSelected([]); setTableKey((k) => k + 1); setBulkBusy(false);
  };

  const columns: Column<ApiVerification>[] = [
    { key: "biz", header: "Business", sortable: true, value: (r) => r.businessName, render: (r) => <PersonCell name={r.businessName} sub={`${r.category?.name ?? "—"} · ${r.city ?? "—"}`} avatar={r.logoUrl ?? undefined} /> },
    { key: "owner", header: "Owner", render: (r) => <span className="text-xs font-medium">{r.owner.name}</span> },
    { key: "sub", header: "Submitted", sortable: true, value: (r) => r.submittedAt, render: (r) => <span className="text-xs">{shortDate(r.submittedAt)}</span> },
    { key: "attempt", header: "Attempt", render: (r) => (r.attempt > 1 ? <Badge variant="purple"><RefreshCcw className="h-3 w-3" />Resubmission</Badge> : <span className="text-xs text-muted-foreground">First time</span>) },
    { key: "docs", header: "Documents", render: (r) => <span className="inline-flex items-center gap-1 text-xs"><FileText className="h-3.5 w-3.5 text-muted-foreground" />{r.documents.length}</span> },
    tab === "PENDING"
      ? { key: "sla", header: "SLA", sortable: true, value: (r) => daysSince(r.submittedAt), render: (r) => <SlaBadge days={daysSince(r.submittedAt)} /> }
      : { key: "rev", header: "Reviewed", render: (r) => <span className="text-xs text-muted-foreground">{r.lastDecision ? `${shortDate(r.lastDecision.at)} · ${r.lastDecision.by}` : "—"}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={toUiStatus(r.status)} /> },
  ];

  const tabs = [["PENDING", "Pending", Clock], ["APPROVED", "Approved", CheckCircle2], ["REJECTED", "Rejected", XCircle]] as const;
  const countOf = (t: Tab) => counts[toApiStatus(t)] ?? 0;

  return (
    <AdminPage>
      {header}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pending" value={countOf("PENDING")} icon={Clock} tone="amber" hint="awaiting review" />
        <StatCard label="Approved" value={countOf("APPROVED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Rejected" value={countOf("REJECTED")} icon={XCircle} tone="rose" />
        <StatCard label="Resubmissions" value={resubmissions} icon={RefreshCcw} tone="violet" />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-border/80 bg-card p-3.5">
        {tabs.map(([value, label, Icon]) => (
          <button key={value} type="button" onClick={() => { setTab(value); setSelected([]); setTableKey((k) => k + 1); }}
            className={cn("inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
              tab === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
            <Icon className="h-3.5 w-3.5" />{label}
            <span className={cn("rounded px-1.5 py-0.5 text-[11px] leading-none tabular-nums", tab === value ? "bg-primary-foreground/20" : "bg-muted")}>{countOf(value)}</span>
          </button>
        ))}
      </div>

      <DataTable key={`${tab}-${tableKey}`} rows={rows} columns={columns} selectable={tab === "PENDING"} onSelectionChange={setSelected}
        searchPlaceholder="Search business or owner…" searchText={(r) => `${r.businessName} ${r.owner.name} ${r.category?.name ?? ""}`}
        onRowClick={(r) => setOpenId(r.id)} empty="Nothing in this queue"
        toolbar={tab === "PENDING" && selected.length > 0 ? <Button className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold" disabled={bulkBusy} onClick={bulkApprove}>{bulkBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}Approve selected ({selected.length})</Button> : null} />

      <Dialog open={!!current && !action} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-md sm:max-w-2xl">
          {current && (<>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">{current.businessName}<StatusBadge status={toUiStatus(current.status)} />{current.status === "PENDING" && <SlaBadge days={daysSince(current.submittedAt)} />}</DialogTitle>
              <DialogDescription>Submitted {shortDate(current.submittedAt)} · attempt {current.attempt}</DialogDescription>
            </DialogHeader>
            <DetailList items={[
              { label: "Owner", value: current.owner.name }, { label: "Category", value: current.category?.name ?? "—" },
              { label: "Address", value: current.address }, { label: "Phone", value: current.phone },
            ]} />
            {current.lastDecision && !isRichTextEmpty(current.lastDecision.note) && (
              <div className="rounded-md bg-muted/60 px-4 py-3 text-sm text-muted-foreground"><p className="mb-1 text-xs font-bold uppercase tracking-wide text-foreground">Last decision · {current.lastDecision.title}</p><RichText html={current.lastDecision.note} /></div>
            )}

            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">Documents</p>
              {current.documents.length === 0 ? <p className="text-sm text-muted-foreground">No documents uploaded — the business cannot be verified yet.</p> : (
                <ul className="space-y-2">
                  {current.documents.map((d) => (
                    <li key={d.id} className="flex items-center gap-4 rounded-md border border-border/70 p-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><FileText className="h-5 w-5" /></span>
                      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{DOC_LABEL[d.type] ?? d.type}</p><p className="truncate text-xs text-muted-foreground">{d.fileName} · {formatBytes(d.size)}</p></div>
                      <StatusBadge status={d.status} />
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-muted-foreground">Open the business page to view the document files.</p>
            </div>

            <DialogFooter className="gap-2 sm:justify-between">
              <Button variant="outline" asChild className="h-11 rounded-md"><Link href={`/businesses/${current.id}`}>Open business</Link></Button>
              {current.status === "PENDING" && <div className="flex flex-wrap gap-2"><Button variant="destructive" className="h-11 rounded-md" onClick={() => setAction("reject")}>Reject</Button><Button className="h-11 rounded-md px-6" onClick={() => setAction("verify")}>Approve</Button></div>}
            </DialogFooter>
          </>)}
        </DialogContent>
      </Dialog>

      {current && action && (
        <DecisionDialog key={action} title={action === "verify" ? `Approve ${current.businessName}?` : `Reject ${current.businessName}?`}
          description={action === "verify" ? "It will be able to publish services and receive orders." : "The provider will be asked to resubmit documents."}
          confirmLabel={action === "verify" ? "Approve" : "Reject"} destructive={action === "reject"} noteRequired={action === "reject"} pending={decide.isPending}
          onCancel={() => setAction(null)}
          onConfirm={(note) => decide.mutate({ id: current.id, action, note }, { onSuccess: close })} />
      )}
    </AdminPage>
  );
}
