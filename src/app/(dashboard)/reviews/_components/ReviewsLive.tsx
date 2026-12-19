"use client";

import { useState } from "react";
import { Check, EyeOff, Flag, Loader2, Search, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, PageHeader, Panel, StatCard, StatusBadge } from "@/components/admin/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LIMIT, ListState, NoteDialog, Pager, card, th, useDebounced } from "../../_finance/parts";
import type { ApiAdminReview, ReviewSort } from "@/features/reviews/api";
import { STATUS_LABEL, dateTime, excerpt } from "@/features/reviews/adapter";
import { useAdminReview, useAdminReviews, useBulkHide, useDismissReport, useHideReview, useReviewSettings, useSaveReviewSettings, useShowReview } from "@/features/reviews/hooks";

type Tab = "all" | "FLAGGED" | "reported" | "HIDDEN" | "VISIBLE";
const Stars = ({ n }: { n: number }) => <span className="inline-flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= n ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />)}</span>;
const badge = (r: { status: ApiAdminReview["status"] }) => <StatusBadge status={r.status === "VISIBLE" ? "PUBLISHED" : r.status} label={STATUS_LABEL[r.status]} />;
type Action = { r: ApiAdminReview; mode: "hide" | "dismiss" };

function Detail({ id, onClose, onAction }: { id: string; onClose: () => void; onAction: (a: Action) => void }) {
  const q = useAdminReview(id);
  const show = useShowReview();
  const r = q.data;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] sm:max-w-lg gap-0 overflow-y-auto rounded-md p-0">
        <DialogHeader className="border-b border-border/60 bg-muted/30 px-6 py-5">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold">Review{r && badge(r)}</DialogTitle>
          <DialogDescription>{r ? `${r.service.title} · ${r.order.number}` : "Loading…"}</DialogDescription>
        </DialogHeader>
        {q.isLoading ? (
          <div className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <div className="h-5 w-40 animate-pulse rounded bg-muted" />
              <div className="h-5 w-20 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-24 w-full animate-pulse rounded-lg bg-muted/60" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 animate-pulse rounded-lg bg-muted/50" />
              <div className="h-16 animate-pulse rounded-lg bg-muted/50" />
            </div>
          </div>
        )
          : !r ? <p className="px-6 py-10 text-center text-sm text-muted-foreground">Could not load this review.</p> : (
          <div className="space-y-5 px-6 py-6">
            <div className="rounded-md border border-border/70 p-4"><Stars n={r.rating} /><p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{r.text || "(no comment)"}</p></div>
            {r.reply && <div className="rounded-md border-l-4 border-primary bg-primary/5 p-4"><p className="text-xs font-bold uppercase tracking-wide text-primary">Provider reply</p><p className="mt-1 text-sm">{r.reply.text}</p></div>}
            <DetailList items={[
              { label: "Customer", value: `${r.customer.name} · ${r.customer.email}` },
              { label: "Provider", value: r.provider.name },
              { label: "Posted", value: `${dateTime(r.createdAt)}${r.editedAt ? ` (edited ${dateTime(r.editedAt)})` : ""}` },
              ...(r.flaggedReason ? [{ label: "Flagged", value: r.flaggedReason }] : []),
              ...(r.hiddenReason ? [{ label: "Hidden because", value: r.hiddenReason }] : []),
            ]} />
            {r.reports.length > 0 && (
              <div className="space-y-2"><p className="text-sm font-semibold">Reports ({r.reports.length})</p>
                {r.reports.map((p) => (
                  <div key={p.id} className="rounded-md border border-border/70 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2"><span className="font-medium">{p.reporterName}</span><span className="text-xs text-muted-foreground">{p.status.toLowerCase()} · {dateTime(p.createdAt)}</span></div>
                    <p className="mt-1 text-muted-foreground">{p.reason}</p>
                    {p.decisionNote && <p className="mt-1 text-xs text-muted-foreground">Decision note: {p.decisionNote}</p>}
                  </div>))}
              </div>)}
          </div>)}
        <DialogFooter className="gap-2 border-t border-border/60 bg-muted/30 px-6 py-4 sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {r && r.status !== "VISIBLE" && <Button className="h-10 rounded-md" disabled={show.isPending} onClick={() => show.mutate(r.id, { onSuccess: onClose })}>{r.status === "FLAGGED" ? "Approve & publish" : "Show again"}</Button>}
            {r && r.status !== "HIDDEN" && <Button variant="outline" className="h-10 rounded-md" onClick={() => onAction({ r, mode: "hide" })}>Hide</Button>}
            {r && r.openReports > 0 && <Button variant="outline" className="h-10 rounded-md" onClick={() => onAction({ r, mode: "dismiss" })}>Dismiss report</Button>}
          </div>
          <Button variant="outline" className="h-10 rounded-md" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Keywords() {
  const settings = useReviewSettings();
  const save = useSaveReviewSettings();
  const [word, setWord] = useState("");
  const s = settings.data;
  if (settings.isError) return <p className="text-sm text-muted-foreground">Keyword settings need the Settings permission.</p>;
  if (!s) return (
    <div className="space-y-3 py-2">
      <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
      <div className="flex gap-2">
        <div className="h-7 w-20 animate-pulse rounded bg-muted/60" />
        <div className="h-7 w-24 animate-pulse rounded bg-muted/60" />
      </div>
    </div>
  );
  const add = () => { const w = word.trim().toLowerCase(); if (w && !s.flaggedKeywords.includes(w)) save.mutate({ flaggedKeywords: [...s.flaggedKeywords, w] }); setWord(""); };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {s.flaggedKeywords.length === 0 && <span className="text-sm text-muted-foreground">No keywords yet.</span>}
        {s.flaggedKeywords.map((w) => (
          <span key={w} className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-700">{w}
            <button type="button" aria-label={`Remove ${w}`} disabled={save.isPending} onClick={() => save.mutate({ flaggedKeywords: s.flaggedKeywords.filter((x) => x !== w) })}><X className="h-3 w-3" /></button></span>))}
      </div>
      <div className="flex gap-2"><Input value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Add a keyword" className="h-10 rounded-md" /><Button className="h-10 rounded-md" disabled={save.isPending || !word.trim()} onClick={add}>Add</Button></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.autoFlag} disabled={save.isPending} onChange={(e) => save.mutate({ autoFlag: e.target.checked })} />Auto-flag reviews that contain a keyword</label>
    </div>
  );
}

/** Reviews moderation backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_REVIEWS=true). */
export default function ReviewsLive() {
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("all");
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dSearch = useDebounced(search);
  const hide = useHideReview();
  const dismiss = useDismissReport();
  const show = useShowReview();
  const bulkHide = useBulkHide();

  const q = useAdminReviews({
    page, limit: LIMIT, sort, search: dSearch.trim() || undefined, rating: rating === "all" ? undefined : Number(rating),
    ...(tab === "reported" ? { reported: true } : tab === "all" ? {} : { status: tab }),
  });
  const rows = q.data?.data ?? [];
  const counts = q.data?.meta?.counts;
  const summary = q.data?.meta?.summary;
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); setSelected([]); };
  const close = () => { setAction(null); setError(null); };
  const confirm = (note: string | undefined) => {
    if (!action) return;
    const cb = { onSuccess: () => { close(); setOpenId(null); }, onError: (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong") };
    if (action.mode === "hide") hide.mutate({ id: action.r.id, reason: note ?? "" }, cb);
    else dismiss.mutate({ id: action.r.id, note }, cb);
  };
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <AdminPage>
      <PageHeader title="Reviews & Moderation" description="Keep reviews honest: approve, hide or remove content that breaks the rules." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Average rating" value={(summary?.ratingAvg ?? 0).toFixed(2)} icon={Star} tone="amber" hint={`${summary?.ratingCount ?? 0} public reviews`} />
        <StatCard label="Needs a decision" value={(counts?.FLAGGED ?? 0) + (counts?.openReports ?? 0)} icon={Flag} tone="rose" hint={`${counts?.FLAGGED ?? 0} flagged · ${counts?.openReports ?? 0} open reports`} />
        <StatCard label="Hidden" value={counts?.HIDDEN ?? 0} icon={EyeOff} tone="violet" hint="not visible publicly" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Tabs value={tab} onChange={(v) => { reset(setTab)(v as Tab); }} items={[
            { value: "all", label: "All", count: counts?.all ?? 0 }, { value: "FLAGGED", label: "Flagged", count: counts?.FLAGGED ?? 0 },
            { value: "reported", label: "Reported", count: counts?.openReports ?? 0 }, { value: "HIDDEN", label: "Hidden", count: counts?.HIDDEN ?? 0 }, { value: "VISIBLE", label: "Published", count: counts?.VISIBLE ?? 0 },
          ]} />
          <div className={card}>
            <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-xs">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search review text, customer, service…" aria-label="Search" className="h-12 rounded-md bg-muted/30 pl-11 text-sm" />
              </div>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <Select value={rating} onValueChange={reset(setRating)}><SelectTrigger aria-label="Rating" className="h-12 w-[150px] rounded-md"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Any rating</SelectItem>{[5, 4, 3, 2, 1].map((n) => <SelectItem key={n} value={String(n)}>{n} star{n > 1 ? "s" : ""}</SelectItem>)}</SelectContent></Select>
                <Select value={sort} onValueChange={(v) => reset(setSort)(v as ReviewSort)}><SelectTrigger aria-label="Sort" className="h-12 w-[160px] rounded-md"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="highest">Highest rated</SelectItem><SelectItem value="lowest">Lowest rated</SelectItem></SelectContent></Select>
                {selected.length > 0 && <Button variant="outline" className="h-10 rounded-md" onClick={() => setBulk(true)}><EyeOff className="h-4 w-4" />Hide {selected.length} selected</Button>}
              </div>
            </div>
            <ListState q={q} rows={rows.length} noun="reviews">
              <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
                <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={`${th} w-10`} /><th className={th}>Rating</th><th className={th}>Review</th><th className={th}>Customer</th><th className={th}>Service / provider</th><th className={th}>Date</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                    <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>{r.status !== "HIDDEN" && <input type="checkbox" aria-label="Select review" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} />}</td>
                    <td className="px-5 py-4"><Stars n={r.rating} /></td>
                    <td className="px-5 py-4"><div className="max-w-[320px]"><p className="line-clamp-2 text-sm">{excerpt(r.text)}</p>
                      {(r.flaggedReason || r.openReports > 0) && <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-700"><Flag className="h-3.5 w-3.5" />{r.flaggedReason ?? `${r.openReports} open report${r.openReports === 1 ? "" : "s"}`}</p>}</div></td>
                    <td className="px-5 py-4"><p className="text-sm font-semibold">{r.customer.name}</p></td>
                    <td className="px-5 py-4"><p className="line-clamp-1 text-sm font-medium">{r.service.title}</p><p className="text-xs text-muted-foreground">{r.provider.name}</p></td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">{dateTime(r.createdAt)}</td>
                    <td className="px-5 py-4">{badge(r)}</td>
                    <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5">
                        {r.status !== "VISIBLE" && <Button size="sm" variant="outline" className="rounded-md" disabled={show.isPending} onClick={() => show.mutate(r.id)}><Check className="h-4 w-4" />{r.status === "FLAGGED" ? "Approve" : "Show"}</Button>}
                        {r.status !== "HIDDEN" && <Button size="icon" variant="ghost" className="h-9 w-9 rounded-md" aria-label="Hide review" onClick={() => { setError(null); setAction({ r, mode: "hide" }); }}><EyeOff className="h-4 w-4" /></Button>}
                      </div>
                    </td>
                  </tr>))}</tbody></table></div>
            </ListState>
            <Pager meta={q.data?.meta} page={page} onPage={(p) => { setPage(p); setSelected([]); }} />
          </div>
        </div>
        <div className="space-y-6">
          <Panel title="Rating distribution">
            <div className="space-y-2.5">{([5, 4, 3, 2, 1] as const).map((n) => {
              const c = summary?.distribution?.[String(n)] ?? 0; const max = Math.max(1, ...Object.values(summary?.distribution ?? {}));
              return <div key={n} className="flex items-center gap-3 text-sm"><span className="w-8 font-semibold">{n}★</span><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(c / max) * 100}%` }} /></div><span className="w-6 text-right text-muted-foreground">{c}</span></div>;
            })}</div>
          </Panel>
          <Panel title="Auto-flag keywords" description="Reviews containing these wait for a moderator"><Keywords /></Panel>
        </div>
      </div>

      {openId && !action && <Detail id={openId} onClose={() => setOpenId(null)} onAction={(a) => { setError(null); setAction(a); }} />}
      {action?.mode === "hide" && <NoteDialog title="Hide this review?" description="Hidden reviews disappear from the website and the ratings. The reviewer is told it was removed (without your note)." fieldLabel="Moderation note" confirmLabel="Hide review" destructive required pending={hide.isPending} error={error} onCancel={close} onConfirm={confirm} />}
      {action?.mode === "dismiss" && <NoteDialog title="Dismiss the report?" description="The review stays public." fieldLabel="Note" confirmLabel="Dismiss report" pending={dismiss.isPending} error={error} onCancel={close} onConfirm={confirm} />}
      {bulk && <NoteDialog title={`Hide ${selected.length} review${selected.length === 1 ? "" : "s"}?`} fieldLabel="Moderation note" confirmLabel="Hide" destructive required pending={bulkHide.isPending} onCancel={() => setBulk(false)}
        onConfirm={(note) => bulkHide.mutate({ ids: selected, reason: note ?? "" }, { onSuccess: () => { setBulk(false); setSelected([]); } })} />}
    </AdminPage>
  );
}
