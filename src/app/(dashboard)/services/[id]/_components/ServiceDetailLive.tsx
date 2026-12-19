"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Ban, Building2, CheckCircle2, ChevronLeft, ChevronRight, Clock, EyeOff, FileText, History, Loader2, ListChecks, NotebookPen, Package, RefreshCw, RotateCcw, ShoppingBag, Sparkles, Star, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { ApiError } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import { SectionTitle } from "../../../_market/parts";
import DecisionDialog from "../../../businesses/_components/DecisionDialog";
import type { ServiceAction } from "@/features/services/api";
import { FLAG_LABEL, actionLabel, durationLabel, noteTone } from "@/features/services/adapter";
import { useAddServiceNote, useAdminService, useFeatureService, useServiceAction } from "@/features/services/hooks";

const DLG: Record<ServiceAction, { title: string; description: string; label: string; destructive?: boolean; required?: boolean }> = {
  approve: { title: "Approve this service?", description: "It becomes visible to customers immediately.", label: "Approve" },
  reject: { title: "Reject this service?", description: "It returns to draft and the provider is told why.", label: "Reject", destructive: true, required: true },
  "request-changes": { title: "Request changes", description: "It returns to draft; the provider can edit and resubmit.", label: "Send request", required: true },
  suspend: { title: "Suspend this service?", description: "Hidden from customers; the provider is notified with your message.", label: "Suspend", destructive: true, required: true },
  unpublish: { title: "Unpublish this service?", description: "It returns to draft until the provider republishes it.", label: "Unpublish" },
  reinstate: { title: "Reinstate this service?", description: "It will be visible to customers again.", label: "Reinstate" },
};
const HL = { INCLUDED: "What's included", EXCLUDED: "Not included", FEATURE: "Key features" } as const;

/** Service details backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_SERVICES=true). */
export default function ServiceDetailLive({ id }: { id: string }) {
  const q = useAdminService(id);
  const act = useServiceAction();
  const feature = useFeatureService();
  const addNote = useAddServiceNote();
  const [dialog, setDialog] = useState<ServiceAction | null>(null);
  const [gallery, setGallery] = useState(0);
  const [note, setNote] = useState("");

  const back = { href: "/services", label: "Back to services" };
  if (q.isLoading) {
    return (
      <AdminPage>
        <PageHeader title="Service" back={back} />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-2" />
          <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      </AdminPage>
    );
  }
  if (q.isError || !q.data) {
    const missing = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 400);
    return (
      <AdminPage><PageHeader title={missing ? "Service not found" : "Could not load service"} back={back} />
        <EmptyState icon={missing ? Package : Ban} title={missing ? "This service does not exist" : "Something went wrong"} description={missing ? undefined : q.error instanceof Error ? q.error.message : "Please try again."} />
        {!missing && <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>}
      </AdminPage>
    );
  }

  const s = q.data;
  const p = s.provider;
  const images = [...s.images].sort((a, b) => a.sortOrder - b.sortOrder);
  const gi = Math.min(gallery, Math.max(0, images.length - 1));
  const go = (d: number) => setGallery((g) => (Math.min(g, images.length - 1) + d + images.length) % images.length);
  const outline = "h-11 gap-2 rounded-md px-5 font-semibold";
  const danger = `${outline} border-rose-500/40 text-rose-600 hover:bg-rose-500/10 hover:text-rose-600`;
  const dlg = dialog ? DLG[dialog] : null;
  const grouped = (["INCLUDED", "EXCLUDED", "FEATURE"] as const).map((t) => ({ t, items: s.highlights.filter((h) => h.type === t) })).filter((g) => g.items.length);

  return (
    <AdminPage>
      <Link href="/services" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />Back to services</Link>

      <section className="overflow-hidden rounded-md border border-border/70 bg-card">
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4">
            <div className="group relative aspect-[16/10] overflow-hidden rounded-md bg-muted shadow-md">
              {images.length > 0
                // eslint-disable-next-line @next/next/no-img-element
                ? <img key={gi} src={images[gi].url} alt={s.title} className="h-full w-full object-cover animate-in fade-in duration-300" />
                : <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">No images uploaded</div>}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-background/95 px-1.5 py-1 shadow-sm backdrop-blur"><StatusBadge status={s.status} /></span>
                {s.isFeatured && <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-sm"><Sparkles className="h-3.5 w-3.5" />Featured</span>}
              </div>
              {images.length > 1 && <>
                <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{gi + 1} / {images.length}</span>
                <button type="button" onClick={() => go(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-md backdrop-blur transition-opacity hover:bg-background group-hover:opacity-100"><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" onClick={() => go(1)} aria-label="Next image" className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-md backdrop-blur transition-opacity hover:bg-background group-hover:opacity-100"><ChevronRight className="h-5 w-5" /></button>
              </>}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((im, i) => (
                  <button key={im.id} type="button" onClick={() => setGallery(i)} aria-label={`Show image ${i + 1}`} aria-current={gi === i}
                    className={cn("relative aspect-[4/3] overflow-hidden rounded-md border-2 transition-all", gi === i ? "border-primary shadow-md ring-2 ring-primary/20" : "border-transparent opacity-70 hover:opacity-100")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold">{s.category?.name ?? "Uncategorised"}</span>
                {s.subCategory && <span className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold text-muted-foreground">{s.subCategory.name}</span>}
              </div>
              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{s.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{s.ratingAvg.toFixed(1)} <span className="font-normal text-muted-foreground">({s.ratingCount} reviews)</span></span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground"><ShoppingBag className="h-4 w-4" />{s.ordersCount} orders</span>
              </div>
            </div>

            <div className="rounded-md bg-primary/5 p-5 ring-1 ring-primary/15">
              <p className="text-sm text-muted-foreground">Price per booking</p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight text-primary">{money(s.price)}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Duration</p><p className="mt-1 flex items-center gap-1.5 text-base font-bold"><Clock className="h-4 w-4 text-primary" />{durationLabel(s.duration)}</p></div>
              <div className="rounded-md bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Listed</p><p className="mt-1 text-base font-bold">{shortDate(s.createAt)}</p></div>
              <div className="col-span-2 rounded-md bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Service ID</p><p className="mt-1 truncate text-base font-bold">{s.id}</p></div>
            </div>

            <div className="rounded-md border border-border/70 p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Offered by</p>
              <PersonCell name={p.businessName ?? p.name} sub={p.businessName ? p.name : p.email} avatar={p.logoUrl ?? undefined} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {p.businessId && <Button asChild variant="outline" size="sm" className="h-9 gap-2 rounded-md"><Link href={`/businesses/${p.businessId}`}><Building2 className="h-4 w-4" />Business</Link></Button>}
                {p.businessStatus && <StatusBadge status={p.businessStatus} />}
              </div>
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-5">
              {s.status === "PENDING_APPROVAL" && <>
                <Button className={outline} onClick={() => setDialog("approve")}><CheckCircle2 className="h-4 w-4" />Approve</Button>
                <Button variant="outline" className={outline} onClick={() => setDialog("request-changes")}><AlertTriangle className="h-4 w-4" />Request changes</Button>
                <Button variant="outline" className={danger} onClick={() => setDialog("reject")}><XCircle className="h-4 w-4" />Reject</Button>
              </>}
              {s.status === "SUSPENDED" && <Button className={outline} onClick={() => setDialog("reinstate")}><RotateCcw className="h-4 w-4" />Reinstate</Button>}
              {s.status === "PUBLISHED" && <>
                <Button variant={s.isFeatured ? "default" : "outline"} className={outline} disabled={feature.isPending} onClick={() => feature.mutate({ id: s.id, featured: !s.isFeatured })}><Sparkles className="h-4 w-4" />{s.isFeatured ? "Featured" : "Feature"}</Button>
                <Button variant="outline" className={outline} onClick={() => setDialog("unpublish")}><EyeOff className="h-4 w-4" />Unpublish</Button>
                <Button variant="outline" className={danger} onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>
              </>}
              {s.status === "DRAFT" && <p className="text-sm text-muted-foreground">Draft — waiting for the provider to submit it for review.</p>}
            </div>
          </div>
        </div>
      </section>

      {s.checks.length > 0 && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-5">
          <p className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-400"><AlertTriangle className="h-4 w-4" />Automatic checks flagged {s.checks.length} issue{s.checks.length > 1 ? "s" : ""}</p>
          <ul className="list-disc space-y-1 pl-6 text-sm text-amber-800 dark:text-amber-300">{s.checks.map((c) => <li key={c.key}>{c.label}</li>)}</ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total orders" value={s.ordersCount} icon={ShoppingBag} tone="violet" />
        <StatCard label="Average rating" value={s.ratingCount ? s.ratingAvg.toFixed(1) : "—"} icon={Star} tone="amber" />
        <StatCard label="Reviews" value={s.ratingCount} icon={FileText} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="overflow-hidden rounded-md border border-border/70 bg-card">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={FileText} title="Description" description="What the provider promises customers" /></div>
            <div className="p-6">
              <RichText html={s.description} className="text-base leading-relaxed text-muted-foreground" />
              {s.flagReason && s.status !== "PUBLISHED" && !isRichTextEmpty(s.flagReason) && (
                <div className="mt-4 rounded-md border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
                  <p className="font-bold">{s.flagType ? FLAG_LABEL[s.flagType] ?? s.flagType : "Flagged"}</p><RichText html={s.flagReason} />
                </div>
              )}
            </div>
          </section>

          {grouped.length > 0 && (
            <section className="overflow-hidden rounded-md border border-border/70 bg-card">
              <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={ListChecks} title="Highlights" /></div>
              <div className="grid gap-6 p-6 sm:grid-cols-2">
                {grouped.map((g) => (
                  <div key={g.t}>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{HL[g.t]}</p>
                    <ul className="space-y-1.5 text-sm">{g.items.map((h) => <li key={h.id} className="flex items-start gap-2">{g.t === "EXCLUDED" ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />}<span>{h.text}</span></li>)}</ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Pricing & details"><DetailList items={[
            { label: "Price", value: money(s.price) }, { label: "Duration", value: durationLabel(s.duration) }, { label: "Listed", value: shortDate(s.createAt) },
            { label: "Submitted", value: s.submittedAt ? shortDate(s.submittedAt) : "—" }, { label: "Category", value: s.category?.name ?? "—" }, { label: "Subcategory", value: s.subCategory?.name ?? "—" },
            { label: "Provider email", value: p.email }, { label: "Provider phone", value: p.phone ?? "—" },
          ]} /></Panel>

          <section className="overflow-hidden rounded-md border border-border/70 bg-card">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={NotebookPen} title="Add a note" description="Visible to admins only" /></div>
            <div className="space-y-4 p-6">
              <RichTextEditor value={note} onChange={setNote} placeholder="Add an internal note about this service…" minHeight={120} />
              <Button className="h-11 gap-2 rounded-md px-5 font-semibold" disabled={isRichTextEmpty(note) || addNote.isPending}
                onClick={() => addNote.mutate({ id: s.id, note }, { onSuccess: () => setNote("") })}>
                {addNote.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <NotebookPen className="h-4 w-4" />}Add note
              </Button>
            </div>
          </section>

          <section className="overflow-hidden rounded-md border border-border/70 bg-card">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={History} title="Moderation history" /></div>
            {s.notes.length === 0 ? <p className="p-6 text-sm text-muted-foreground">No moderation activity yet.</p> : (
              <ol className="relative m-6 space-y-5 border-l border-border pl-6">
                {s.notes.map((n) => (
                  <li key={n.id} className="relative"><span className={cn("absolute -left-[31px] top-1.5 h-3 w-3 rounded-full ring-4 ring-card", noteTone(n.action))} />
                    <p className="text-sm font-semibold">{actionLabel(n.action)}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{shortDate(n.createdAt)} · {n.authorName}</p>
                    {!isRichTextEmpty(n.note) && <div className="mt-2 rounded-md bg-muted/60 px-3 py-2 text-sm text-muted-foreground"><RichText html={n.note} /></div>}</li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      {dialog && dlg && (
        <DecisionDialog key={dialog} title={dlg.title} description={dlg.description} confirmLabel={dlg.label} destructive={dlg.destructive} noteRequired={dlg.required} pending={act.isPending}
          onCancel={() => setDialog(null)}
          onConfirm={(reason) => act.mutate({ id: s.id, action: dialog, reason }, { onSuccess: () => setDialog(null) })} />
      )}
    </AdminPage>
  );
}
