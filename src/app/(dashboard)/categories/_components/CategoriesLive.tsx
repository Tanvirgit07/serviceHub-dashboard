"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Ban, Check, Eye, ImageIcon, Inbox, Layers, Loader2, Pencil, Percent, Plus, RefreshCw, Search, Tags, Trash2, X } from "lucide-react";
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
import { FilterPills } from "../../_market/parts";
import ImagePicker from "./ImagePicker";

interface Draft { id?: string; name: string; description: string; commissionRate: string; image: string | null; subCategories: { name: string }[] }
const EMPTY: Draft = { name: "", description: "", commissionRate: "", image: null, subCategories: [{ name: "" }, { name: "" }, { name: "" }] };
type Filter = "all" | "on" | "off";

function RequestsPanel({ rows }: { rows: ApiCategoryRequest[] }) {
  const review = useReviewRequest();
  const [inspecting, setInspecting] = useState<ApiCategoryRequest | null>(null);
  const [editedName, setEditedName] = useState("");
  const [rejecting, setRejecting] = useState<ApiCategoryRequest | null>(null);
  const [note, setNote] = useState("");

  const openDetails = (r: ApiCategoryRequest) => {
    setInspecting(r);
    setEditedName(r.name);
  };
  const inspectingItems = inspecting
    ? (inspecting.suggestedItems?.length
        ? inspecting.suggestedItems
        : (inspecting.suggestedSubCategories ?? []).map((name) => ({ name, description: "", icon: null, image: null })))
    : [];

  return (
    <Panel title="Category & service type requests" description="Providers asked for these categories or service types. Review details before approving.">
      <ul className="divide-y divide-border/60">
        {rows.map((r) => {
          const items = r.suggestedItems?.length ? r.suggestedItems : (r.suggestedSubCategories ?? []).map((name) => ({ name, description: "", icon: null, image: null }));
          return (
            <li key={r.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                {r.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.image} alt={r.name} className="h-14 w-20 shrink-0 rounded-md border border-border object-cover" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{r.name}</p>
                    <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                      {r.targetCategory ? `Service Type under ${r.targetCategory.name}` : "New Category"}
                    </span>
                    {r.icon && (
                      <span className="rounded-full border border-border bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary">
                        icon: {r.icon}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">by {r.provider.name} · {new Date(r.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}</p>
                  {r.reason && <RichText html={r.reason} className="mt-1 line-clamp-2 text-sm text-muted-foreground" />}
                  {items.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-muted-foreground">{items.length} service type{items.length === 1 ? "" : "s"}:</span>
                      {items.map((sub) => (
                        <span key={sub.name} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium">
                          {sub.image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={sub.image} alt={sub.name} className="h-4 w-4 rounded-full object-cover" />
                          )}
                          {sub.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button variant="outline" className="h-10 gap-1.5 rounded-md" onClick={() => openDetails(r)}>
                  <Eye className="h-4 w-4" />View Details
                </Button>
                <Button variant="outline" className="h-10 rounded-md" disabled={review.isPending} onClick={() => { setRejecting(r); setNote(""); }}>Reject</Button>
                <Button className="h-10 gap-1.5 rounded-md" disabled={review.isPending} onClick={() => review.mutate({ id: r.id, decision: "approve" })}><Check className="h-4 w-4" />Approve</Button>
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={!!inspecting} onOpenChange={(o) => !o && setInspecting(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md p-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:max-w-2xl">
          {inspecting && (
            <>
              <div className="relative h-52 w-full overflow-hidden bg-muted">
                {inspecting.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={inspecting.image} alt={inspecting.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-primary/10 via-muted to-muted text-muted-foreground">
                    <ImageIcon className="h-8 w-8 opacity-60" />
                    <span className="text-xs font-medium">No cover image provided</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
                <div className="absolute left-6 top-5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-neutral-900 backdrop-blur">
                    {inspecting.targetCategory ? `Service Type · ${inspecting.targetCategory.name}` : "New Category Request"}
                  </span>
                  <span className="rounded-full bg-amber-400/95 px-3 py-1 text-[11px] font-bold text-amber-950">
                    Pending Review
                  </span>
                </div>
                <div className="absolute inset-x-6 bottom-5 text-white">
                  <DialogHeader className="text-left">
                    <DialogTitle className="text-2xl font-extrabold tracking-tight text-white">{inspecting.name}</DialogTitle>
                    <DialogDescription className="text-xs text-white/80">
                      Requested by <span className="font-semibold text-white">{inspecting.provider.name}</span> ({inspecting.provider.email}) ·{" "}
                      {new Date(inspecting.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
                    </DialogDescription>
                  </DialogHeader>
                </div>
              </div>

              <div className="space-y-5 p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 rounded-md border border-border/70 bg-muted/20 p-4">
                    <Label htmlFor="req-edit-name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {inspecting.targetCategory ? "Service type name" : "Category name"}
                    </Label>
                    <Input
                      id="req-edit-name"
                      value={editedName}
                      maxLength={60}
                      onChange={(e) => setEditedName(e.target.value)}
                      className="h-10 rounded-md bg-background text-sm font-semibold"
                    />
                    <p className="text-[11px] text-muted-foreground">You can fix spelling before approving.</p>
                  </div>

                  <div className="space-y-1.5 rounded-md border border-border/70 bg-muted/20 p-4">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Provider reason / description</Label>
                    {inspecting.reason && !isRichTextEmpty(inspecting.reason)
                      ? <RichText html={inspecting.reason} className="text-sm leading-relaxed text-foreground/90" />
                      : <p className="text-sm text-muted-foreground">No description provided.</p>}
                  </div>
                </div>

                {!inspecting.targetCategory && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Requested service types ({inspectingItems.length})
                      </Label>
                    </div>
                    {inspectingItems.length === 0 ? (
                      <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                        No service types were included with this request.
                      </p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {inspectingItems.map((sub, i) => (
                          <div key={`${sub.name}-${i}`} className="flex items-start gap-3 rounded-md border border-border/70 bg-card p-3.5">
                            <div className="relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
                              {sub.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={sub.image} alt={sub.name} className="h-full w-full object-cover" />
                              ) : (
                                <ImageIcon className="h-5 w-5 text-muted-foreground opacity-60" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate text-sm font-bold text-foreground">{sub.name}</p>
                                {sub.icon && (
                                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                    {sub.icon}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                                {sub.description || "No description provided."}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <DialogFooter className="gap-2 border-t border-border/60 pt-4 sm:gap-2">
                  <Button variant="outline" className="h-11 rounded-md" onClick={() => setInspecting(null)}>Close</Button>
                  <Button
                    variant="outline"
                    className="h-11 rounded-md text-rose-600 hover:bg-rose-500/10 hover:text-rose-600"
                    disabled={review.isPending}
                    onClick={() => {
                      const target = inspecting;
                      setInspecting(null);
                      setRejecting(target);
                      setNote("");
                    }}
                  >
                    Reject
                  </Button>
                  <Button
                    className="h-11 gap-1.5 rounded-md px-6"
                    disabled={review.isPending || editedName.trim().length < 2}
                    onClick={() => {
                      const trimmed = editedName.trim();
                      review.mutate(
                        { id: inspecting.id, decision: "approve", ...(trimmed !== inspecting.name ? { name: trimmed } : {}) },
                        { onSuccess: () => setInspecting(null) },
                      );
                    }}
                  >
                    {review.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Approve &amp; Publish
                  </Button>
                </DialogFooter>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader><DialogTitle>Reject “{rejecting?.name}”?</DialogTitle><DialogDescription>Tell the provider why — they will see this note.</DialogDescription></DialogHeader>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Already covered by Cleaning" aria-label="Reason" className="h-12 rounded-md text-sm" maxLength={1000} />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" className="h-11 rounded-md" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" className="h-11 rounded-md" disabled={!note.trim() || review.isPending} onClick={() => rejecting && review.mutate({ id: rejecting.id, decision: "reject", note: note.trim() }, { onSuccess: () => setRejecting(null) })}>Reject request</Button>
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
  if (q.isLoading) {
    return (
      <AdminPage>
        {header}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="h-14 animate-pulse rounded-md border border-border/80 bg-card" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-md border border-border/80 bg-card">
              <div className="h-32 w-full animate-pulse bg-muted" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                <div className="h-9 w-full animate-pulse rounded-md bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </AdminPage>
    );
  }
  if (q.isError) {
    return (
      <AdminPage>{header}
        <EmptyState icon={Ban} title="Could not load categories" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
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
    const subCategories = draft.subCategories.map((s) => ({ name: s.name.trim() })).filter((s) => s.name.length >= 2);
    const data = { name, description, image: draft.image, commissionRate, ...(draft.id ? {} : { subCategories }) };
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
        actions={<Button className="h-11 gap-2 rounded-md px-5 font-semibold" onClick={() => setDraft(EMPTY)}><Plus className="h-4 w-4" />New category</Button>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Categories" value={cats.length} icon={Layers} />
        <StatCard label="Active" value={active} icon={Check} tone="emerald" />
        <StatCard label="Subcategories" value={subs} icon={Tags} tone="violet" />
        <StatCard label="Avg. commission" value={`${avgRate}%`} icon={Percent} tone="amber" />
      </div>

      {requests.data && requests.data.length > 0 && <RequestsPanel rows={requests.data} />}

      <div className="flex flex-col gap-3 rounded-md border border-border/70 bg-card p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-96">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories or subcategories…" aria-label="Search categories" className="h-12 rounded-md bg-muted/30 pl-11 pr-11 text-sm" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>}
        </div>
        <FilterPills<Filter> value={filter} onChange={setFilter} items={[{ value: "all", label: "All", count: counts.all }, { value: "on", label: "Active", count: counts.on }, { value: "off", label: "Disabled", count: counts.off }]} />
      </div>

      {visible.length === 0 ? <EmptyState icon={cats.length === 0 ? Inbox : Layers} title={cats.length === 0 ? "No categories yet" : "No categories found"} description={cats.length === 0 ? "Create the first category to get started." : "Try another search, or create a new category."} /> : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => {
            const idx = cats.findIndex((x) => x.id === c.id);
            return (
              <li key={c.id} className={cn("flex flex-col justify-between overflow-hidden rounded-md border bg-card transition-colors hover:border-border", c.status === "ACTIVE" ? "border-border/80" : "border-dashed border-border")}>
                <div>
                  <div className="relative h-32 overflow-hidden bg-muted/60">
                    {c.image ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.image} alt={c.name} className={cn("h-full w-full object-cover", c.status !== "ACTIVE" && "grayscale")} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                      </>
                    ) : (
                      <>
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 pb-6 text-muted-foreground">
                          <ImageIcon className="h-6 w-6 opacity-60" />
                          <span className="text-[11px] font-medium">No image</span>
                        </div>
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 to-transparent" />
                      </>
                    )}
                    <span className={cn("absolute left-3 top-3 inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-semibold backdrop-blur", c.status === "ACTIVE" ? "bg-emerald-500/90 text-white" : "bg-background/90 text-muted-foreground")}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", c.status === "ACTIVE" ? "bg-white" : "bg-muted-foreground")} />{c.status === "ACTIVE" ? "Active" : "Disabled"}
                    </span>
                    <span className="absolute right-3 top-3 rounded bg-background/90 px-2 py-0.5 text-[11px] font-semibold text-foreground backdrop-blur">{rateLabel(c)}</span>
                    <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
                      <div className="min-w-0"><h3 className="truncate text-base font-bold tracking-tight">{c.name}</h3><p className="text-xs text-white/80">{c.subCategories.length} subcategories</p></div>
                      <Switch checked={c.status === "ACTIVE"} disabled={setStatus.isPending} onCheckedChange={() => toggle(c)} aria-label={`Toggle ${c.name}`} />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-border/60 border-b border-border/60 bg-muted/20 text-center">
                    <div className="py-2.5"><p className="text-base font-bold tabular-nums">{c.servicesCount}</p><p className="text-[11px] text-muted-foreground">Services</p></div>
                    <div className="py-2.5"><p className="text-base font-bold tabular-nums">{c.subCategories.length}</p><p className="text-[11px] text-muted-foreground">Subcategories</p></div>
                    <div className="py-2.5"><p className="text-base font-bold tabular-nums">{rate(c) ?? "—"}{rate(c) !== undefined && "%"}</p><p className="text-[11px] text-muted-foreground">Commission</p></div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-3.5 p-4">
                  <div className="space-y-3">
                    {c.description && !isRichTextEmpty(c.description) ? <div className="line-clamp-2 text-xs leading-relaxed text-muted-foreground"><RichText html={c.description} className="text-xs leading-relaxed text-muted-foreground [&_p]:m-0" /></div> : <p className="text-xs text-muted-foreground">No description yet.</p>}

                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.subCategories.map((s) => editSub?.id === s.id ? (
                        <span key={s.id} className="inline-flex items-center gap-1">
                          <Input autoFocus value={editSub.value} onChange={(e) => setEditSub({ ...editSub, value: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") saveSub(); if (e.key === "Escape") setEditSub(null); }} className="h-8 w-36 rounded-md text-xs" />
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={saveSub} aria-label="Save"><Check className="h-3.5 w-3.5" /></Button>
                        </span>
                      ) : (
                        <span key={s.id} className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 py-1 pl-2.5 pr-1 text-xs font-medium">
                          <button onClick={() => setEditSub({ cat: c.id, id: s.id, value: s.name })} className="hover:text-primary" title="Rename">{s.name}</button>
                          <button onClick={() => removeSub.mutate({ id: c.id, subId: s.id })} aria-label={`Remove ${s.name}`} className="rounded p-0.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"><X className="h-3 w-3" /></button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Input value={newSub[c.id] ?? ""} onChange={(e) => setNewSub((n) => ({ ...n, [c.id]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && submitSub(c)} placeholder="Add subcategory…" aria-label={`Add subcategory to ${c.name}`} className="h-9 rounded-md text-xs" maxLength={60} />
                      <Button size="icon" variant="outline" className="h-9 w-9 shrink-0 rounded-md" disabled={addSub.isPending} onClick={() => submitSub(c)} aria-label="Add subcategory"><Plus className="h-4 w-4" /></Button>
                    </div>

                    <div className="flex items-center justify-between border-t border-border/60 pt-3">
                      <div className="flex gap-1.5">
                        <Button variant="outline" size="icon" className="h-8 w-8 rounded-md" disabled={idx === 0 || reorder.isPending} onClick={() => move(c.id, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
                        <Button variant="outline" size="icon" className="h-8 w-8 rounded-md" disabled={idx === cats.length - 1 || reorder.isPending} onClick={() => move(c.id, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
                      </div>
                      <div className="flex gap-1.5">
                        <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-md px-3 text-xs" onClick={() => setDraft({ id: c.id, name: c.name, description: c.description, commissionRate: c.commissionRate === null ? "" : String(c.commissionRate), image: c.image, subCategories: [] })}><Pencil className="h-3.5 w-3.5" />Edit</Button>
                        <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-md px-3 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setRemove(c)}><Trash2 className="h-3.5 w-3.5" />Delete</Button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!draft} onOpenChange={(o) => !o && !saving && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md p-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:max-w-2xl">
          <DialogHeader className="border-b border-border/60 bg-muted/20 px-6 py-4 text-left">
            <DialogTitle className="text-lg font-bold tracking-tight">{draft?.id ? "Edit category" : "New category"}</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">Customers see the photo, name and description when browsing.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-5 px-6 py-5">
              <div className="space-y-2 rounded-md border border-border/70 bg-muted/15 p-4">
                <Label className="text-sm font-semibold">Cover photo</Label>
                <ImagePicker value={draft.image} onChange={(image) => setDraft((d) => (d ? { ...d, image } : d))} onUpload={async (f) => (await categoriesApi.uploadImage(f)).url} />
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_210px]">
                <div className="space-y-1.5">
                  <Label htmlFor="cn" className="text-sm font-semibold">Name</Label>
                  <Input id="cn" value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-10 rounded-md text-sm" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cr" className="text-sm font-semibold">Commission rate (%)</Label>
                  <Input id="cr" type="number" min={0} max={50} step="0.5" value={draft.commissionRate} placeholder={defaultRate === undefined ? "Default" : `Default (${defaultRate})`} onChange={(e) => setDraft({ ...draft, commissionRate: e.target.value })} className="h-10 rounded-md text-sm" />
                  <p className="text-[11px] text-muted-foreground">Leave empty to use platform default.</p>
                </div>
              </div>
              {!draft.id && (
                <div className="space-y-2.5 rounded-md border border-border/70 bg-muted/15 p-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">Service types (optional)</Label>
                    {draft.subCategories.length < 10 && (
                      <button
                        type="button"
                        onClick={() => setDraft((d) => (d ? { ...d, subCategories: [...d.subCategories, { name: "" }] } : d))}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" />Add more
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {draft.subCategories.map((sub, i) => (
                      <Input
                        key={i}
                        maxLength={60}
                        value={sub.name}
                        onChange={(e) => setDraft((d) => (d ? { ...d, subCategories: d.subCategories.map((x, idx) => (idx === i ? { name: e.target.value } : x)) } : d))}
                        placeholder={`Service type ${i + 1}`}
                        className="h-10 rounded-md text-sm"
                      />
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-sm font-semibold">Description</Label>
                <RichTextEditor value={draft.description} onChange={(v) => setDraft((d) => (d ? { ...d, description: v } : d))} placeholder="Describe what services belong in this category…" minHeight={150} />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 border-t border-border/60 bg-muted/20 px-6 py-3.5">
            <Button variant="outline" className="h-9 rounded-md px-4 text-sm" disabled={saving} onClick={() => setDraft(null)}>Cancel</Button>
            <Button className="h-9 gap-2 rounded-md px-5 text-sm font-semibold" disabled={saving} onClick={save}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}{draft?.id ? "Save changes" : "Create category"}</Button>
          </DialogFooter>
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
