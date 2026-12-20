"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, FolderTree, Layers, Pencil, Percent, Plus, Search, Store, Tags, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, EmptyState, PageHeader, StatCard } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty, stripHtml } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { CATEGORIES, SERVICES, type Category } from "@/data/adminData";
import { FilterPills } from "../../_market/parts";
import { categoryImage } from "../../_market/covers";
import { USE_BACKEND_CATEGORIES } from "@/lib/backend";
import CategoriesLive from "./CategoriesLive";

interface Draft { id?: string; name: string; description: string; commissionRate: string }
const EMPTY: Draft = { name: "", description: "", commissionRate: "10" };
type Filter = "all" | "on" | "off";

function CategoriesDummy() {
  const [cats, setCats] = useState<Category[]>(CATEGORIES);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [disable, setDisable] = useState<string | null>(null);
  const [remove, setRemove] = useState<string | null>(null);
  const [newSub, setNewSub] = useState<Record<string, string>>({});
  const [editSub, setEditSub] = useState<{ cat: string; id: string; value: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const servicesIn = (name: string) => SERVICES.filter((s) => s.category === name).length;
  const update = (id: string, fn: (c: Category) => Category) => setCats((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));
  const move = (id: string, d: -1 | 1) => setCats((cs) => { const n = [...cs]; const i = n.findIndex((c) => c.id === id); const j = i + d; if (i < 0 || j < 0 || j >= n.length) return cs; [n[i], n[j]] = [n[j], n[i]]; return n; });

  const toggle = (c: Category) => {
    if (c.status === "ACTIVE" && servicesIn(c.name) > 0) return setDisable(c.id);
    update(c.id, (x) => ({ ...x, status: x.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }));
    toast.success(`${c.name} ${c.status === "ACTIVE" ? "disabled" : "enabled"}`);
  };

  const save = () => {
    if (!draft) return;
    const rate = Number(draft.commissionRate);
    const description = isRichTextEmpty(draft.description) ? "" : draft.description.trim();
    if (!draft.name.trim()) return toast.error("Category name is required");
    if (Number.isNaN(rate) || rate < 0 || rate > 50) return toast.error("Commission must be between 0 and 50%");
    if (draft.id) {
      update(draft.id, (c) => ({ ...c, name: draft.name.trim(), description, commissionRate: rate }));
      toast.success("Category updated");
    } else {
      const id = `cat-${Date.now()}`;
      setCats((cs) => [...cs, { id, name: draft.name.trim(), slug: draft.name.trim().toLowerCase().replace(/\s+/g, "-"), description, status: "ACTIVE", commissionRate: rate, subcategories: [] }]);
      toast.success("Category created");
    }
    setDraft(null);
  };

  const addSub = (c: Category) => {
    const v = (newSub[c.id] ?? "").trim();
    if (!v) return;
    if (c.subcategories.some((s) => s.name.toLowerCase() === v.toLowerCase())) return toast.error("Subcategory already exists");
    update(c.id, (x) => ({ ...x, subcategories: [...x.subcategories, { id: `${x.id}-s${Date.now()}`, name: v }] }));
    setNewSub((n) => ({ ...n, [c.id]: "" }));
  };
  const saveSub = () => {
    if (!editSub) return;
    const v = editSub.value.trim();
    if (!v) return setEditSub(null);
    update(editSub.cat, (x) => ({ ...x, subcategories: x.subcategories.map((s) => (s.id === editSub.id ? { ...s, name: v } : s)) }));
    setEditSub(null);
  };

  const active = cats.filter((c) => c.status === "ACTIVE").length;
  const subs = cats.reduce((n, c) => n + c.subcategories.length, 0);
  const avgRate = cats.length ? (cats.reduce((n, c) => n + c.commissionRate, 0) / cats.length).toFixed(1) : "0";
  const counts: Record<Filter, number> = { all: cats.length, on: active, off: cats.length - active };

  const visible = useMemo(() => {
    const q = query.toLowerCase().trim();
    return cats.filter((c) => {
      if (filter === "on" && c.status !== "ACTIVE") return false;
      if (filter === "off" && c.status === "ACTIVE") return false;
      return !q || c.name.toLowerCase().includes(q) || stripHtml(c.description).toLowerCase().includes(q) || c.subcategories.some((s) => s.name.toLowerCase().includes(q));
    });
  }, [cats, query, filter]);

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

      <div className="flex flex-col gap-3 rounded-md border border-border/70 bg-card p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-96">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories or subcategories…" aria-label="Search categories" className="h-12 rounded-md bg-muted/30 pl-11 pr-11 text-sm" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>}
        </div>
        <FilterPills<Filter> value={filter} onChange={setFilter} items={[{ value: "all", label: "All", count: counts.all }, { value: "on", label: "Active", count: counts.on }, { value: "off", label: "Disabled", count: counts.off }]} />
      </div>

      {visible.length === 0 ? <EmptyState icon={Layers} title="No categories found" description="Try another search, or create a new category." /> : (
        <ul className="grid gap-5 xl:grid-cols-2">
          {visible.map((c) => {
            const idx = cats.findIndex((x) => x.id === c.id);
            const sv = servicesIn(c.name);
            return (
              <li key={c.id} className={cn("overflow-hidden rounded-md border bg-card transition-all hover:-translate-y-0.5 hover:shadow-lg", c.status === "ACTIVE" ? "border-border/70" : "border-dashed border-border")}>
                {/* Photo header */}
                <div className="relative h-44 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={categoryImage(c.name)} alt={c.name} className={cn("h-full w-full object-cover transition-transform duration-700 hover:scale-105", c.status !== "ACTIVE" && "grayscale")} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <span className={cn("absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur", c.status === "ACTIVE" ? "bg-emerald-500/90 text-white" : "bg-background/90 text-muted-foreground")}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", c.status === "ACTIVE" ? "bg-white" : "bg-muted-foreground")} />{c.status === "ACTIVE" ? "Active" : "Disabled"}
                  </span>
                  <span className="absolute right-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-foreground backdrop-blur">{c.commissionRate}% commission</span>
                  <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
                    <div className="min-w-0"><h3 className="truncate text-2xl font-extrabold tracking-tight">{c.name}</h3><p className="mt-0.5 text-sm text-white/80">{c.subcategories.length} subcategories</p></div>
                    <Switch checked={c.status === "ACTIVE"} onCheckedChange={() => toggle(c)} aria-label={`Toggle ${c.name}`} />
                  </div>
                </div>

                {/* Stat tiles */}
                <div className="grid grid-cols-3 divide-x divide-border/60 border-b border-border/60 bg-muted/20 text-center">
                  <div className="py-3.5"><p className="text-xl font-extrabold">{sv}</p><p className="text-xs text-muted-foreground">Services</p></div>
                  <div className="py-3.5"><p className="text-xl font-extrabold">{c.subcategories.length}</p><p className="text-xs text-muted-foreground">Subcategories</p></div>
                  <div className="py-3.5"><p className="text-xl font-extrabold">{c.commissionRate}%</p><p className="text-xs text-muted-foreground">Commission</p></div>
                </div>

                <div className="space-y-5 p-5">
                  {c.description && !isRichTextEmpty(c.description) ? <RichText html={c.description} className="text-sm leading-relaxed text-muted-foreground" /> : <p className="text-sm text-muted-foreground">No description yet.</p>}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {c.subcategories.map((s) => editSub?.id === s.id ? (
                      <span key={s.id} className="inline-flex items-center gap-1">
                        <Input autoFocus value={editSub.value} onChange={(e) => setEditSub({ ...editSub, value: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") saveSub(); if (e.key === "Escape") setEditSub(null); }} className="h-10 w-40 rounded-md text-sm" />
                        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={saveSub} aria-label="Save"><Check className="h-4 w-4" /></Button>
                      </span>
                    ) : (
                      <span key={s.id} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 py-1.5 pl-3.5 pr-2 text-sm font-medium">
                        <button onClick={() => setEditSub({ cat: c.id, id: s.id, value: s.name })} className="hover:text-primary" title="Rename">{s.name}</button>
                        <button onClick={() => update(c.id, (x) => ({ ...x, subcategories: x.subcategories.filter((y) => y.id !== s.id) }))} aria-label={`Remove ${s.name}`} className="rounded-full p-1 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"><X className="h-3.5 w-3.5" /></button>
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Input value={newSub[c.id] ?? ""} onChange={(e) => setNewSub((n) => ({ ...n, [c.id]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && addSub(c)} placeholder="Add subcategory…" aria-label={`Add subcategory to ${c.name}`} className="h-11 rounded-md text-sm" />
                    <Button size="icon" variant="outline" className="h-11 w-11 shrink-0 rounded-md" onClick={() => addSub(c)} aria-label="Add subcategory"><Plus className="h-4 w-4" /></Button>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-4">
                    <div className="flex gap-1.5">
                      <Button variant="outline" size="icon" className="h-10 w-10 rounded-md" disabled={idx === 0} onClick={() => move(c.id, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-10 w-10 rounded-md" disabled={idx === cats.length - 1} onClick={() => move(c.id, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="h-10 gap-2 rounded-md" onClick={() => setDraft({ id: c.id, name: c.name, description: c.description, commissionRate: String(c.commissionRate) })}><Pencil className="h-4 w-4" />Edit</Button>
                      <Button variant="outline" className="h-10 gap-2 rounded-md text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setRemove(c.id)}><Trash2 className="h-4 w-4" />Delete</Button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md p-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:max-w-2xl">
          <DialogHeader className="border-b border-border/60 bg-muted/20 px-6 py-4 text-left">
            <DialogTitle className="text-lg font-bold tracking-tight">{draft?.id ? "Edit category" : "New category"}</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">Customers see the name and description when browsing.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-5 px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_210px]">
                <div className="space-y-1.5"><Label htmlFor="cn" className="text-sm font-semibold">Name</Label><Input id="cn" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-10 rounded-md text-sm" /></div>
                <div className="space-y-1.5"><Label htmlFor="cr" className="text-sm font-semibold">Commission rate (%)</Label><Input id="cr" type="number" min={0} max={50} value={draft.commissionRate} onChange={(e) => setDraft({ ...draft, commissionRate: e.target.value })} className="h-10 rounded-md text-sm" /></div>
              </div>
              <div className="space-y-1.5"><Label className="text-sm font-semibold">Description</Label>
                <RichTextEditor value={draft.description} onChange={(v) => setDraft((d) => (d ? { ...d, description: v } : d))} placeholder="Describe what services belong in this category…" minHeight={150} /></div>
            </div>
          )}
          <DialogFooter className="gap-2 border-t border-border/60 bg-muted/20 px-6 py-3.5">
            <Button variant="outline" className="h-9 rounded-md px-4 text-sm" onClick={() => setDraft(null)}>Cancel</Button>
            <Button className="h-9 rounded-md px-5 text-sm font-semibold" onClick={save}>{draft?.id ? "Save changes" : "Create category"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {disable && <ConfirmDialog open onOpenChange={(o) => !o && setDisable(null)} destructive title="Disable this category?"
        description={`${servicesIn(cats.find((c) => c.id === disable)?.name ?? "")} services will be hidden from customers until it is enabled again.`} confirmLabel="Disable"
        onConfirm={() => { update(disable, (c) => ({ ...c, status: "INACTIVE" })); toast.success("Category disabled"); }} />}
      {remove && <ConfirmDialog open onOpenChange={(o) => !o && setRemove(null)} destructive title="Delete this category?"
        description={servicesIn(cats.find((c) => c.id === remove)?.name ?? "") > 0 ? "This category still has services. Deleting it will leave them uncategorised." : "This cannot be undone."} confirmLabel="Delete"
        onConfirm={() => { setCats((cs) => cs.filter((c) => c.id !== remove)); toast.success("Category deleted"); }} />}
    </AdminPage>
  );
}

/** NEXT_PUBLIC_ADMIN_BACKEND_CATEGORIES=true → real API, otherwise the dummy data above. */
export default function CategoriesManager() {
  return USE_BACKEND_CATEGORIES ? <CategoriesLive /> : <CategoriesDummy />;
}
