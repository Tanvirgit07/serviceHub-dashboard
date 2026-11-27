"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Clock, FileText, RefreshCcw, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, PageHeader, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { cn } from "@/lib/utils";
import { BUSINESSES, TODAY, getProvider } from "@/data/adminData";
import { USE_BACKEND_BUSINESSES } from "@/lib/backend";
import VerificationLive from "./VerificationLive";
import { VERIFICATION_REQUESTS, daysBetween, type VerificationRequest, type VerificationRow, type VerificationStatus } from "@/data/verificationData";

function SlaBadge({ days }: { days: number }) {
  const v = days >= 3 ? "danger" : days >= 2 ? "warning" : "success";
  return <Badge variant={v}><Clock className="h-3 w-3" />{days === 0 ? "Today" : `${days}d waiting`}</Badge>;
}

function VerificationDummy() {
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
    decide(current.id, "APPROVED", isRichTextEmpty(note) ? "All documents verified." : note);
    toast.success(`${current.business.name} verified`); close();
  };
  const reject = () => {
    if (!current) return;
    if (isRichTextEmpty(note)) return toast.error("Add a reason for the rejection");
    decide(current.id, "REJECTED", note); toast.success("Request rejected"); close();
  };
  const requestChanges = () => {
    if (!current) return;
    if (isRichTextEmpty(note)) return toast.error("Tell the provider what to change");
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

      <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs">
        {([["PENDING", "Pending", Clock], ["APPROVED", "Approved", CheckCircle2], ["REJECTED", "Rejected", XCircle]] as const).map(([value, label, Icon]) => (
          <button key={value} type="button" onClick={() => { setTab(value); setSelected([]); setTableKey((k) => k + 1); }}
            className={cn("inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition-all",
              tab === value ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
            <Icon className="h-4 w-4" />{label}
            <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", tab === value ? "bg-primary-foreground/20" : "bg-muted")}>{count(value)}</span>
          </button>
        ))}
      </div>

      <DataTable key={`${tab}-${tableKey}`} rows={visible} columns={columns} selectable={tab === "PENDING"} onSelectionChange={setSelected}
        searchPlaceholder="Search business or owner…" searchText={(r) => `${r.business.name} ${getProvider(r.business.ownerId)?.name ?? ""} ${r.business.category}`}
        onRowClick={(r) => { setOpenId(r.id); setNote(""); }} empty="Nothing in this queue"
        toolbar={tab === "PENDING" && selected.length > 0 ? <Button className="h-12 gap-2 rounded-xl px-5" onClick={bulkApprove}><ShieldCheck className="h-4 w-4" />Approve selected ({selected.length})</Button> : null} />

      <Dialog open={!!current} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-3xl">
          {current && (<>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">{current.business.name}<StatusBadge status={current.status} />{current.status === "PENDING" && <SlaBadge days={daysBetween(current.submittedAt)} />}</DialogTitle>
              <DialogDescription>Submitted {shortDate(current.submittedAt)} · attempt {current.attempt}</DialogDescription>
            </DialogHeader>
            <DetailList items={[
              { label: "Owner", value: getProvider(current.business.ownerId)?.name }, { label: "Category", value: current.business.category },
              { label: "Address", value: current.business.address }, { label: "Phone", value: current.business.phone },
            ]} />
            {current.note && <div className="rounded-2xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground"><p className="mb-1 text-xs font-bold uppercase tracking-wide text-foreground">Note</p><RichText html={current.note} /></div>}

            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">Document checklist</p>
              <ul className="space-y-2">
                {current.docs.map((d, i) => (
                  <li key={d.name} className="flex items-center gap-4 rounded-2xl border border-border/70 p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileText className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{d.type}</p><p className="truncate text-xs text-muted-foreground">{d.name} · {d.size}</p></div>
                    {current.status === "PENDING" ? (
                      <div className="flex gap-1">
                        <Button className="h-10 rounded-xl" variant={d.valid === true ? "default" : "outline"} onClick={() => setDoc(current.id, i, true)}>Valid</Button>
                        <Button className="h-10 rounded-xl" variant={d.valid === false ? "destructive" : "outline"} onClick={() => setDoc(current.id, i, false)}>Invalid</Button>
                      </div>
                    ) : <span className={cn("text-xs font-semibold", d.valid ? "text-emerald-600" : "text-rose-600")}>{d.valid ? "Valid" : "Invalid"}</span>}
                  </li>
                ))}
              </ul>
            </div>

            {current.status === "PENDING" && (<>
              <div className="space-y-2"><label className="text-sm font-semibold">Reviewer note / reason <span className="font-normal text-muted-foreground">(required to reject or request changes)</span></label>
                <RichTextEditor value={note} onChange={setNote} minHeight={140} placeholder="e.g. Trade licence is unreadable, please upload a clearer scan." /></div>
              <DialogFooter className="gap-2 sm:justify-between">
                <Button variant="outline" asChild className="h-11 rounded-xl"><Link href={`/businesses/${current.business.id}`}>Open business</Link></Button>
                <div className="flex flex-wrap gap-2"><Button variant="outline" className="h-11 rounded-xl" onClick={requestChanges}>Request changes</Button><Button variant="destructive" className="h-11 rounded-xl" onClick={reject}>Reject</Button><Button className="h-11 rounded-xl px-6" onClick={approve}>Approve</Button></div>
              </DialogFooter>
            </>)}
          </>)}
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}

export default function VerificationQueue() {
  return USE_BACKEND_BUSINESSES ? <VerificationLive /> : <VerificationDummy />;
}
