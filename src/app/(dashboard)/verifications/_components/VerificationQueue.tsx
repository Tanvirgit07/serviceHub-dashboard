"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Clock, FileText, RefreshCcw, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, PageHeader, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { cn } from "@/lib/utils";
import { BUSINESSES, TODAY, getProvider } from "@/data/adminData";
import { VERIFICATION_REQUESTS, daysBetween, type VerificationRequest, type VerificationRow, type VerificationStatus } from "@/data/verificationData";

function SlaBadge({ days }: { days: number }) {
  const v = days >= 3 ? "danger" : days >= 2 ? "warning" : "success";
  return <Badge variant={v}><Clock className="h-3 w-3" />{days === 0 ? "Today" : `${days}d waiting`}</Badge>;
}

export default function VerificationQueue() {
  const [requests, setRequests] = useState<VerificationRequest[]>(VERIFICATION_REQUESTS);
  const [tab, setTab] = useState<VerificationStatus>("PENDING");
  const [selected, setSelected] = useState<string[]>([]);
  const [tableKey, setTableKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const rows: VerificationRow[] = useMemo(
    () => requests.map((r) => ({ ...r, business: BUSINESSES.find((b) => b.id === r.businessId)! })).filter((r) => r.business),
    [requests]
  );
  const count = (s: VerificationStatus) => rows.filter((r) => r.status === s).length;
  const visible = rows.filter((r) => r.status === tab);
  const current = rows.find((r) => r.id === openId) ?? null;

  const decide = (id: string, status: VerificationStatus, text?: string) => {
    setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, status, reviewedAt: TODAY, reviewer: "You (Admin)", note: text || r.note } : r)));
  };
  const setDoc = (id: string, idx: number, valid: boolean) =>
    setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, docs: r.docs.map((d, i) => (i === idx ? { ...d, valid } : d)) } : r)));

  const bulkApprove = () => {
    selected.forEach((id) => decide(id, "APPROVED", "Bulk approved."));
    toast.success(`${selected.length} request${selected.length > 1 ? "s" : ""} approved`);
    setSelected([]);
    setTableKey((k) => k + 1);
  };

  const close = () => { setOpenId(null); setNote(""); };
  const approve = () => {
    if (!current) return;
    if (current.docs.some((d) => d.valid !== true)) return toast.error("Mark every document as valid before approving");
    decide(current.id, "APPROVED", note || "All documents verified.");
    toast.success(`${current.business.name} verified`); close();
  };
  const reject = () => {
    if (!current) return;
    if (!note.trim()) return toast.error("Add a reason for the rejection");
    decide(current.id, "REJECTED", note); toast.success("Request rejected"); close();
  };
  const requestChanges = () => {
    if (!current) return;
    if (!note.trim()) return toast.error("Tell the provider what to change");
    setRequests((rs) => rs.map((r) => (r.id === current.id ? { ...r, note, attempt: r.attempt } : r)));
    toast.success("Change request sent to the provider"); close();
  };

  const columns: Column<VerificationRow>[] = [
    { key: "biz", header: "Business", sortable: true, value: (r) => r.business.name, render: (r) => <PersonCell name={r.business.name} sub={`${r.business.category} · ${r.business.city}`} avatar={r.business.logo} /> },
    { key: "owner", header: "Owner", render: (r) => <span className="text-xs font-medium">{getProvider(r.business.ownerId)?.name}</span> },
    { key: "sub", header: "Submitted", sortable: true, value: (r) => r.submittedAt, render: (r) => <span className="text-xs">{shortDate(r.submittedAt)}</span> },
    { key: "attempt", header: "Attempt", render: (r) => (r.attempt > 1 ? <Badge variant="purple"><RefreshCcw className="h-3 w-3" />Resubmission</Badge> : <span className="text-xs text-muted-foreground">First time</span>) },
    { key: "docs", header: "Documents", render: (r) => <span className="inline-flex items-center gap-1 text-xs"><FileText className="h-3.5 w-3.5 text-muted-foreground" />{r.docs.length}</span> },
    tab === "PENDING"
      ? { key: "sla", header: "SLA", sortable: true, value: (r) => daysBetween(r.submittedAt), render: (r) => <SlaBadge days={daysBetween(r.submittedAt)} /> }
      : { key: "rev", header: "Reviewed", render: (r) => <span className="text-xs text-muted-foreground">{r.reviewedAt ? `${shortDate(r.reviewedAt)} · ${r.reviewer}` : "—"}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <AdminPage>
      <PageHeader title="Verification requests" description="Review business documents and decide who can sell on the marketplace." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pending" value={count("PENDING")} icon={Clock} tone="amber" hint="awaiting review" />
        <StatCard label="Approved" value={count("APPROVED")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Rejected" value={count("REJECTED")} icon={XCircle} tone="rose" />
        <StatCard label="Resubmissions" value={rows.filter((r) => r.attempt > 1 && r.status === "PENDING").length} icon={RefreshCcw} tone="violet" />
      </div>

      <Tabs value={tab} onChange={(v) => { setTab(v as VerificationStatus); setSelected([]); setTableKey((k) => k + 1); }}
        items={[{ value: "PENDING", label: "Pending", count: count("PENDING") }, { value: "APPROVED", label: "Approved", count: count("APPROVED") }, { value: "REJECTED", label: "Rejected", count: count("REJECTED") }]} />

      <DataTable key={`${tab}-${tableKey}`} rows={visible} columns={columns} selectable={tab === "PENDING"} onSelectionChange={setSelected}
        searchPlaceholder="Search business or owner…" searchText={(r) => `${r.business.name} ${getProvider(r.business.ownerId)?.name ?? ""} ${r.business.category}`}
        onRowClick={(r) => { setOpenId(r.id); setNote(""); }} empty="Nothing in this queue"
        toolbar={tab === "PENDING" && selected.length > 0 ? <Button size="sm" onClick={bulkApprove}><ShieldCheck className="h-4 w-4" />Approve selected ({selected.length})</Button> : null} />

      <Dialog open={!!current} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {current && (<>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">{current.business.name}<StatusBadge status={current.status} />{current.status === "PENDING" && <SlaBadge days={daysBetween(current.submittedAt)} />}</DialogTitle>
              <DialogDescription>Submitted {shortDate(current.submittedAt)} · attempt {current.attempt}</DialogDescription>
            </DialogHeader>
            <DetailList items={[
              { label: "Owner", value: getProvider(current.business.ownerId)?.name }, { label: "Category", value: current.business.category },
              { label: "Address", value: current.business.address }, { label: "Phone", value: current.business.phone },
            ]} />
            {current.note && <p className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Note: </span>{current.note}</p>}

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Document checklist</p>
              <ul className="space-y-2">
                {current.docs.map((d, i) => (
                  <li key={d.name} className="flex items-center gap-3 rounded-xl border border-border p-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{d.type}</p><p className="truncate text-xs text-muted-foreground">{d.name} · {d.size}</p></div>
                    {current.status === "PENDING" ? (
                      <div className="flex gap-1">
                        <Button size="sm" variant={d.valid === true ? "default" : "outline"} onClick={() => setDoc(current.id, i, true)}>Valid</Button>
                        <Button size="sm" variant={d.valid === false ? "destructive" : "outline"} onClick={() => setDoc(current.id, i, false)}>Invalid</Button>
                      </div>
                    ) : <span className={cn("text-xs font-semibold", d.valid ? "text-emerald-600" : "text-rose-600")}>{d.valid ? "Valid" : "Invalid"}</span>}
                  </li>
                ))}
              </ul>
            </div>

            {current.status === "PENDING" && (<>
              <div className="space-y-1.5"><label className="text-xs font-semibold">Reviewer note / reason (required to reject or request changes)</label>
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Trade licence is unreadable, please upload a clearer scan." /></div>
              <DialogFooter className="gap-2 sm:justify-between">
                <Button variant="outline" asChild><Link href={`/businesses/${current.business.id}`}>Open business</Link></Button>
                <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={requestChanges}>Request changes</Button><Button variant="destructive" onClick={reject}>Reject</Button><Button onClick={approve}>Approve</Button></div>
              </DialogFooter>
            </>)}
          </>)}
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
