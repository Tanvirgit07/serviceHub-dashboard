"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Ban, Check, Inbox, Layers, Loader2, Pencil, Percent, Plus, RefreshCw, Search, Tags, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, EmptyState, PageHeader, Panel, StatCard } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { categoriesApi, type ApiCategory, type ApiCategoryRequest } from "@/features/categories/api";
import {
  useAddSub, useCategories, useCategoryRequests, useCreateCategory, useDeleteCategory, useRemoveSub, useRenameSub, useReorderCategories,
  useReviewRequest, useSetCategoryStatus, useUpdateCategory,
} from "@/features/categories/hooks";
import { useSettings } from "@/features/settings/hooks";
import { categoryImage } from "../../_market/covers";
import { FilterPills } from "../../_market/parts";
import ImagePicker from "./ImagePicker";

interface Draft { id?: string; name: string; description: string; commissionRate: string; image: string | null }
const EMPTY: Draft = { name: "", description: "", commissionRate: "", image: null };
type Filter = "all" | "on" | "off";

function RequestsPanel({ rows }: { rows: ApiCategoryRequest[] }) {
  const review = useReviewRequest();
  const [rejecting, setRejecting] = useState<ApiCategoryRequest | null>(null);
  const [note, setNote] = useState("");
  return (
    <Panel title="Category requests" description="Providers asked for these categories. Approving creates the category right away.">
      <ul className="divide-y divide-border/60">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-semibold">{r.name}</p>
              <p className="text-xs text-muted-foreground">by {r.provider.name} · {new Date(r.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}</p>
              {r.reason && <RichText html={r.reason} className="mt-1 text-sm text-muted-foreground" />}
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" className="h-10 rounded-xl" disabled={review.isPending} onClick={() => { setRejecting(r); setNote(""); }}>Reject</Button>
              <Button className="h-10 gap-1.5 rounded-xl" disabled={review.isPending} onClick={() => review.mutate({ id: r.id, decision: "approve" })}><Check className="h-4 w-4" />Approve</Button>
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader><DialogTitle>Reject “{rejecting?.name}”?</DialogTitle><DialogDescription>Tell the provider why — they will see this note.</DialogDescription></DialogHeader>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Already covered by Cleaning" aria-label="Reason" className="h-12 rounded-xl text-sm" maxLength={1000} />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" className="h-11 rounded-xl" disabled={!note.trim() || review.isPending} onClick={() => rejecting && review.mutate({ id: rejecting.id, decision: "reject", note: note.trim() }, { onSuccess: () => setRejecting(null) })}>Reject request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

/** Categories backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_CATEGORIES=true). */
export default function CategoriesLive() {
  const q = useCategories();
  const requests = useCategoryRequests();
  const settings = useSettings();
  const defaultRate = settings.data?.commission.defaultRate;

  const create = useCreateCategory();
  const update = useUpdateCategory();
  const setStatus = useSetCategoryStatus();
  const del = useDeleteCategory();
  const reorder = useReorderCategories();
  const addSub = useAddSub();
  const renameSub = useRenameSub();
  const removeSub = useRemoveSub();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [disable, setDisable] = useState<ApiCategory | null>(null);
  const [remove, setRemove] = useState<ApiCategory | null>(null);
  const [newSub, setNewSub] = useState<Record<string, string>>({});
  const [editSub, setEditSub] = useState<{ cat: string; id: string; value: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const cats = useMemo(() => q.data ?? [], [q.data]);
  const rate = (c: ApiCategory) => c.commissionRate ?? defaultRate;
  const rateLabel = (c: ApiCategory) => (c.commissionRate === null ? (defaultRate === undefined ? "Default" : `${defaultRate}% (default)`) : `${c.commissionRate}%`);

  const visible = useMemo(() => {
    const s = query.toLowerCase().trim();
    return cats.filter((c) => {
      if (filter === "on" && c.status !== "ACTIVE") return false;
      if (filter === "off" && c.status === "ACTIVE") return false;
      return !s || c.name.toLowerCase().includes(s) || c.subCategories.some((x) => x.name.toLowerCase().includes(s));
    });
  }, [cats, query, filter]);

  const header = <PageHeader title="Categories" description="Organise the marketplace taxonomy and set per-category commission." />;
  if (q.isLoading) return <AdminPage>{header}<div className="flex items-center justify-center gap-3 py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" />Loading categories…</div></AdminPage>;
  if (q.isError) {
    return (
      <AdminPage>{header}
        <EmptyState icon={Ban} title="Could not load categories" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const active = cats.filter((c) => c.status === "ACTIVE").length;
  const subs = cats.reduce((n, c) => n + c.subCategories.length, 0);
  const rates = cats.map(rate).filter((r): r is number => r !== undefined);
  const avgRate = rates.length ? (rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(1) : "0";
  const counts: Record<Filter, number> = { all: cats.length, on: active, off: cats.length - active };

  const toggle = (c: ApiCategory) => {
    if (c.status === "ACTIVE" && c.servicesCount > 0) return setDisable(c);
    setStatus.mutate({ id: c.id, status: c.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" });
  };

  const move = (id: string, d: -1 | 1) => {
    const ids = cats.map((c) => c.id); const i = ids.indexOf(id); const j = i + d;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    reorder.mutate(ids);
  };

  const save = () => {
    if (!draft) return;
    const name = draft.name.trim();
    const raw = draft.commissionRate.trim();
    const commissionRate = raw === "" ? null : Number(raw);
    if (name.length < 2) return toast.error("Category name must be at least 2 characters");
    if (commissionRate !== null && (Number.isNaN(commissionRate) || commissionRate < 0 || commissionRate > 50)) return toast.error("Commission must be between 0 and 50%");
    const description = isRichTextEmpty(draft.description) ? "" : draft.description.trim();
    const data = { name, description, image: draft.image, commissionRate };
    const done = { onSuccess: () => setDraft(null) };
    if (draft.id) update.mutate({ id: draft.id, data }, done); else create.mutate(data, done);
  };

  const submitSub = (c: ApiCategory) => {
    const v = (newSub[c.id] ?? "").trim();
    if (!v) return;
    addSub.mutate({ id: c.id, name: v }, { onSuccess: () => setNewSub((n) => ({ ...n, [c.id]: "" })) });
  };
  const saveSub = () => {
    if (!editSub) return;
    const v = editSub.value.trim();
    if (!v) return setEditSub(null);
    renameSub.mutate({ id: editSub.cat, subId: editSub.id, name: v }, { onSuccess: () => setEditSub(null) });
  };

  const saving = create.isPending || update.isPending;
  return (
    <AdminPage>
      <PageHeader title="Categories" description="Organise the marketplace taxonomy and set per-category commission."
        actions={<Button className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => setDraft(EMPTY)}><Plus className="h-4 w-4" />New category</Button>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Categories" value={cats.length} icon={Layers} />
        <StatCard label="Active" value={active} icon={Check} tone="emerald" />
        <StatCard label="Subcategories" value={subs} icon={Tags} tone="violet" />
        <StatCard label="Avg. commission" value={`${avgRate}%`} icon={Percent} tone="amber" />
      </div>

      {requests.data && requests.data.length > 0 && <RequestsPanel rows={requests.data} />}

      <div className="flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-96">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories or subcategories…" aria-label="Search categories" className="h-12 rounded-xl bg-muted/30 pl-11 pr-11 text-sm" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>}
        </div>
        <FilterPills<Filter> value={filter} onChange={setFilter} items={[{ value: "all", label: "All", count: counts.all }, { value: "on", label: "Active", count: counts.on }, { value: "off", label: "Disabled", count: counts.off }]} />
      </div>

      {visible.length === 0 ? <EmptyState icon={cats.length === 0 ? Inbox : Layers} title={cats.length === 0 ? "No categories yet" : "No categories found"} description={cats.length === 0 ? "Create the first category to get started." : "Try another search, or create a new category."} /> : (
        <ul className="grid gap-5 xl:grid-cols-2">
          {visible.map((c) => {
            const idx = cats.findIndex((x) => x.id === c.id);
            return (
              <li key={c.id} className={cn("overflow-hidden rounded-3xl border bg-card shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-lg", c.status === "ACTIVE" ? "border-border/70" : "border-dashed border-border")}>
                <div className="relative h-44 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image ?? categoryImage(c.name)} alt={c.name} className={cn("h-full w-full object-cover transition-transform duration-700 hover:scale-105", c.status !== "ACTIVE" && "grayscale")} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <span className={cn("absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur", c.status === "ACTIVE" ? "bg-emerald-500/90 text-white" : "bg-background/90 text-muted-foreground")}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", c.status === "ACTIVE" ? "bg-white" : "bg-muted-foreground")} />{c.status === "ACTIVE" ? "Active" : "Disabled"}
                  </span>
                  <span className="absolute right-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-foreground backdrop-blur">{rateLabel(c)} commission</span>
                  <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
                    <div className="min-w-0"><h3 className="truncate text-2xl font-extrabold tracking-tight">{c.name}</h3><p className="mt-0.5 text-sm text-white/80">{c.subCategories.length} subcategories</p></div>
                    <Switch checked={c.status === "ACTIVE"} disabled={setStatus.isPending} onCheckedChange={() => toggle(c)} aria-label={`Toggle ${c.name}`} />
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-border/60 border-b border-border/60 bg-muted/20 text-center">
                  <div className="py-3.5"><p className="text-xl font-extrabold">{c.servicesCount}</p><p className="text-xs text-muted-foreground">Services</p></div>
                  <div className="py-3.5"><p className="text-xl font-extrabold">{c.subCategories.length}</p><p className="text-xs text-muted-foreground">Subcategories</p></div>
                  <div className="py-3.5"><p className="text-xl font-extrabold">{rate(c) ?? "—"}{rate(c) !== undefined && "%"}</p><p className="text-xs text-muted-foreground">Commission</p></div>
                </div>

                <div className="space-y-5 p-5">
                  {c.description && !isRichTextEmpty(c.description) ? <RichText html={c.description} className="text-sm leading-relaxed text-muted-foreground" /> : <p className="text-sm text-muted-foreground">No description yet.</p>}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {c.subCategories.map((s) => editSub?.id === s.id ? (
                      <span key={s.id} className="inline-flex items-center gap-1">
                        <Input autoFocus value={editSub.value} onChange={(e) => setEditSub({ ...editSub, value: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") saveSub(); if (e.key === "Escape") setEditSub(null); }} className="h-10 w-40 rounded-xl text-sm" />
                        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={saveSub} aria-label="Save"><Check className="h-4 w-4" /></Button>
                      </span>
                    ) : (
                      <span key={s.id} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 py-1.5 pl-3.5 pr-2 text-sm font-medium">
                        <button onClick={() => setEditSub({ cat: c.id, id: s.id, value: s.name })} className="hover:text-primary" title="Rename">{s.name}</button>
                        <button onClick={() => removeSub.mutate({ id: c.id, subId: s.id })} aria-label={`Remove ${s.name}`} className="rounded-full p-1 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"><X className="h-3.5 w-3.5" /></button>
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Input value={newSub[c.id] ?? ""} onChange={(e) => setNewSub((n) => ({ ...n, [c.id]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && submitSub(c)} placeholder="Add subcategory…" aria-label={`Add subcategory to ${c.name}`} className="h-11 rounded-xl text-sm" maxLength={60} />
                    <Button size="icon" variant="outline" className="h-11 w-11 shrink-0 rounded-xl" disabled={addSub.isPending} onClick={() => submitSub(c)} aria-label="Add subcategory"><Plus className="h-4 w-4" /></Button>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-4">
                    <div className="flex gap-1.5">
                      <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" disabled={idx === 0 || reorder.isPending} onClick={() => move(c.id, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" disabled={idx === cats.length - 1 || reorder.isPending} onClick={() => move(c.id, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="h-10 gap-2 rounded-xl" onClick={() => setDraft({ id: c.id, name: c.name, description: c.description, commissionRate: c.commissionRate === null ? "" : String(c.commissionRate), image: c.image })}><Pencil className="h-4 w-4" />Edit</Button>
                      <Button variant="outline" className="h-10 gap-2 rounded-xl text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setRemove(c)}><Trash2 className="h-4 w-4" />Delete</Button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!draft} onOpenChange={(o) => !o && !saving && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-2xl">
          <DialogHeader><DialogTitle className="text-lg font-bold">{draft?.id ? "Edit category" : "New category"}</DialogTitle><DialogDescription>Customers see the photo, name and description when browsing.</DialogDescription></DialogHeader>
          {draft && <div className="space-y-5">
            <div className="space-y-2"><Label className="text-sm font-semibold">Cover photo</Label>
              <ImagePicker value={draft.image} onChange={(image) => setDraft((d) => (d ? { ...d, image } : d))} onUpload={async (f) => (await categoriesApi.uploadImage(f)).url} fallback={draft.name.trim() ? categoryImage(draft.name.trim()) : undefined} /></div>
            <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
              <div className="space-y-2"><Label htmlFor="cn" className="text-sm font-semibold">Name</Label><Input id="cn" value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-12 rounded-xl text-sm" /></div>
              <div className="space-y-2"><Label htmlFor="cr" className="text-sm font-semibold">Commission rate (%)</Label>
                <Input id="cr" type="number" min={0} max={50} step="0.5" value={draft.commissionRate} placeholder={defaultRate === undefined ? "Default" : `Default (${defaultRate})`} onChange={(e) => setDraft({ ...draft, commissionRate: e.target.value })} className="h-12 rounded-xl text-sm" />
                <p className="text-xs text-muted-foreground">Leave empty to use the platform default.</p></div>
            </div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Description</Label>
              <RichTextEditor value={draft.description} onChange={(v) => setDraft((d) => (d ? { ...d, description: v } : d))} placeholder="Describe what services belong in this category…" minHeight={160} /></div>
          </div>}
          <DialogFooter className="gap-2 sm:gap-0"><Button variant="outline" className="h-11 rounded-xl" disabled={saving} onClick={() => setDraft(null)}>Cancel</Button><Button className="h-11 gap-2 rounded-xl px-6" disabled={saving} onClick={save}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}{draft?.id ? "Save changes" : "Create category"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {disable && <ConfirmDialog open onOpenChange={(o) => !o && setDisable(null)} destructive title="Disable this category?"
        description={`${disable.servicesCount} service(s) use “${disable.name}”. They stay as they are, but providers can no longer add new services to it until you enable it again.`} confirmLabel="Disable anyway"
        onConfirm={() => setStatus.mutate({ id: disable.id, status: "INACTIVE", force: true })} />}
      {remove && <ConfirmDialog open onOpenChange={(o) => !o && setRemove(null)} destructive title="Delete this category?"
        description={remove.servicesCount > 0 ? `${remove.servicesCount} service(s) still use this category, so it cannot be deleted. Disable it instead.` : "This cannot be undone."} confirmLabel={remove.servicesCount > 0 ? "Close" : "Delete"}
        onConfirm={() => { if (remove.servicesCount === 0) del.mutate(remove.id); }} />}
    </AdminPage>
  );
}
