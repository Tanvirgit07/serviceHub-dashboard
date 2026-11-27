"use client";

import React, { useState } from "react";
import { EyeOff, Flag, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { AdminPage, Panel, PageHeader, PersonCell, StatCard, StatusBadge, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { FLAG_WORDS, REVIEWS, type ReviewItem } from "@/data/reviewsData";
import { USE_BACKEND_REVIEWS } from "@/lib/backend";
import ReviewsLive from "./ReviewsLive";
import { getCustomer, getProvider, getService } from "@/data/adminData";

function Stars({ n }: { n: number }) {
  return <span className="inline-flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= n ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />)}</span>;
}

function Highlight({ text }: { text: string }) {
  const re = new RegExp(`(${FLAG_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return <>{text.split(re).map((part, i) => (FLAG_WORDS.includes(part.toLowerCase()) ? <mark key={i} className="rounded bg-rose-500/15 px-0.5 text-rose-700">{part}</mark> : <span key={i}>{part}</span>))}</>;
}

function ReviewsDummy() {
  const [rows, setRows] = useState<ReviewItem[]>(REVIEWS);
  const [tab, setTab] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<{ ids: string[]; mode: "hide" | "delete" } | null>(null);

  const count = (s: string) => (s === "all" ? rows.length : rows.filter((r) => r.status === s).length);
  const avg = (rows.reduce((t, r) => t + r.rating, 0) / rows.length).toFixed(2);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: rows.filter((r) => r.rating === n).length }));
  const maxC = Math.max(...dist.map((d) => d.c), 1);

  const setStatus = (ids: string[], status: ReviewItem["status"]) => setRows((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, status, reportCount: status === "PUBLISHED" ? 0 : r.reportCount } : r)));
  const visible = tab === "all" ? rows : rows.filter((r) => r.status === tab);

  const columns: Column<ReviewItem>[] = [
    { key: "rating", header: "Rating", sortable: true, value: (r) => r.rating, render: (r) => <Stars n={r.rating} /> },
    { key: "text", header: "Review", render: (r) => (
      <div className="max-w-[360px]"><p className="line-clamp-2 text-sm"><Highlight text={r.text} /></p>{r.flagReason && <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-700"><Flag className="h-3.5 w-3.5" />{r.flagReason} · {r.reportCount} report{r.reportCount === 1 ? "" : "s"}</p>}</div>) },
    { key: "customer", header: "Customer", render: (r) => <PersonCell name={getCustomer(r.customerId)?.name ?? "—"} avatar={getCustomer(r.customerId)?.avatar} /> },
    { key: "service", header: "Service / provider", render: (r) => <div><p className="line-clamp-1 text-sm font-medium">{getService(r.serviceId)?.title}</p><p className="text-xs text-muted-foreground">{getProvider(r.providerId)?.name}</p></div> },
    { key: "date", header: "Date", sortable: true, value: (r) => r.date, render: (r) => <span className="text-sm text-muted-foreground">{shortDate(r.date)}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status === "FLAGGED" ? "FLAGGED" : r.status} /> },
    { key: "actions", header: "", align: "right", render: (r) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        {r.status !== "PUBLISHED" && <Button size="sm" variant="outline" className="rounded-xl" onClick={() => { setStatus([r.id], "PUBLISHED"); toast.success("Review approved & published"); }}>Approve</Button>}
        {r.status !== "HIDDEN" && <Button size="icon" className="h-9 w-9 rounded-xl" variant="ghost" aria-label="Hide review" onClick={() => setConfirm({ ids: [r.id], mode: "hide" })}><EyeOff className="h-4 w-4" /></Button>}
        <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-destructive" aria-label="Delete review" onClick={() => setConfirm({ ids: [r.id], mode: "delete" })}><Trash2 className="h-4 w-4" /></Button>
      </div>) },
  ];

  return (
    <AdminPage>
      <PageHeader title="Reviews & Moderation" description="Keep reviews honest: approve, hide or remove content that breaks the rules." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Average rating" value={avg} icon={Star} tone="amber" hint={`${rows.length} reviews`} />
        <StatCard label="Flagged for review" value={count("FLAGGED")} icon={Flag} tone="rose" hint="auto-flagged or reported" />
        <StatCard label="Hidden" value={count("HIDDEN")} icon={EyeOff} tone="violet" hint="not visible publicly" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Tabs value={tab} onChange={(v) => { setTab(v); setSelected([]); }} items={[{ value: "all", label: "All", count: count("all") }, { value: "FLAGGED", label: "Flagged", count: count("FLAGGED") }, { value: "HIDDEN", label: "Hidden", count: count("HIDDEN") }]} />
          <DataTable key={tab} rows={visible} columns={columns} pageSize={8} selectable onSelectionChange={setSelected} searchPlaceholder="Search review text, customer, service…"
            searchText={(r) => `${r.text} ${getCustomer(r.customerId)?.name} ${getService(r.serviceId)?.title}`}
            filters={[{ key: "rating", label: "Rating", get: (r) => String(r.rating), options: [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? "s" : ""}` })) }]}
            toolbar={selected.length > 0 ? <Button variant="outline" className="h-10 rounded-xl" onClick={() => setConfirm({ ids: selected, mode: "hide" })}><EyeOff className="h-4 w-4" />Hide {selected.length} selected</Button> : undefined} />
        </div>
        <div className="space-y-6">
          <Panel title="Rating distribution">
            <div className="space-y-2.5">{dist.map((d) => (<div key={d.n} className="flex items-center gap-3 text-sm"><span className="w-8 font-semibold">{d.n}★</span><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(d.c / maxC) * 100}%` }} /></div><span className="w-8 text-right text-muted-foreground">{d.c}</span></div>))}</div>
          </Panel>
          <Panel title="Auto-flag keywords" description="Reviews containing these are flagged"><div className="flex flex-wrap gap-1.5">{FLAG_WORDS.map((w) => <span key={w} className="rounded-full bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-700">{w}</span>)}</div></Panel>
        </div>
      </div>

      <ConfirmDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)} destructive withReason
        title={confirm?.mode === "delete" ? "Delete review permanently?" : `Hide ${confirm?.ids.length} review${(confirm?.ids.length ?? 0) > 1 ? "s" : ""}?`}
        description={confirm?.mode === "delete" ? "This cannot be undone. The reviewer will be notified." : "Hidden reviews are not shown on the website but can be restored."}
        confirmLabel={confirm?.mode === "delete" ? "Delete" : "Hide"} reasonLabel="Moderation note"
        onConfirm={() => { if (!confirm) return; if (confirm.mode === "delete") setRows((rs) => rs.filter((r) => !confirm.ids.includes(r.id))); else setStatus(confirm.ids, "HIDDEN"); toast.success(confirm.mode === "delete" ? "Review deleted" : "Review hidden"); setSelected([]); setConfirm(null); }} />
    </AdminPage>
  );
}

export default function ReviewsView() {
  return USE_BACKEND_REVIEWS ? <ReviewsLive /> : <ReviewsDummy />;
}
