"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, Layers, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, EmptyState, PageHeader, StatCard } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";
import { CATEGORIES, SERVICES, type Category } from "@/data/adminData";

interface Draft { id?: string; name: string; description: string; commissionRate: string }
const EMPTY: Draft = { name: "", description: "", commissionRate: "10" };

export default function CategoriesManager() {
  const [cats, setCats] = useState<Category[]>(CATEGORIES);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [disable, setDisable] = useState<string | null>(null);
  const [remove, setRemove] = useState<string | null>(null);
  const [newSub, setNewSub] = useState<Record<string, string>>({});
  const [editSub, setEditSub] = useState<{ cat: string; id: string; value: string } | null>(null);

  const servicesIn = (name: string) => SERVICES.filter((s) => s.category === name).length;
  const update = (id: string, fn: (c: Category) => Category) => setCats((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));
  const move = (i: number, d: -1 | 1) => setCats((cs) => { const n = [...cs]; const j = i + d; if (j < 0 || j >= n.length) return cs; [n[i], n[j]] = [n[j], n[i]]; return n; });

  const toggle = (c: Category) => {
    if (c.status === "ACTIVE" && servicesIn(c.name) > 0) return setDisable(c.id);
    update(c.id, (x) => ({ ...x, status: x.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }));
    toast.success(`${c.name} ${c.status === "ACTIVE" ? "disabled" : "enabled"}`);
  };

  const save = () => {
    if (!draft) return;
    const rate = Number(draft.commissionRate);
    if (!draft.name.trim()) return toast.error("Category name is required");
    if (Number.isNaN(rate) || rate < 0 || rate > 50) return toast.error("Commission must be between 0 and 50%");
    if (draft.id) {
      update(draft.id, (c) => ({ ...c, name: draft.name.trim(), description: draft.description.trim(), commissionRate: rate }));
      toast.success("Category updated");
    } else {
      const id = `cat-${Date.now()}`;
      setCats((cs) => [...cs, { id, name: draft.name.trim(), slug: draft.name.trim().toLowerCase().replace(/\s+/g, "-"), description: draft.description.trim(), status: "ACTIVE", commissionRate: rate, subcategories: [] }]);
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

  return (
    <AdminPage>
      <PageHeader title="Categories" description="Organise the marketplace taxonomy and set per-category commission."
        actions={<Button onClick={() => setDraft(EMPTY)}><Plus className="h-4 w-4" />New category</Button>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Categories" value={cats.length} icon={Layers} />
        <StatCard label="Active" value={active} icon={Check} tone="emerald" />
        <StatCard label="Subcategories" value={subs} icon={Tags} tone="violet" />
        <StatCard label="Avg. commission" value={`${avgRate}%`} icon={Layers} tone="amber" />
      </div>

      {cats.length === 0 ? <EmptyState icon={Layers} title="No categories yet" description="Create your first category to start organising services." /> : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {cats.map((c, i) => (
            <li key={c.id} className={cn("rounded-2xl border border-border bg-card p-5 shadow-sm transition-opacity", c.status === "INACTIVE" && "opacity-70")}>
              <div className="flex items-start gap-3">
                <div className="flex flex-col"><Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon-sm" disabled={i === cats.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-bold">{c.name}</h3>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{c.commissionRate}% commission</span></div>
                  <p className="mt-1 text-xs text-muted-foreground">{c.description || "No description"}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{servicesIn(c.name)} services · {c.subcategories.length} subcategories</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Switch checked={c.status === "ACTIVE"} onCheckedChange={() => toggle(c)} aria-label={`Toggle ${c.name}`} />
                  <div className="flex gap-1">
                    <Button variant="outline" size="icon-sm" aria-label="Edit" onClick={() => setDraft({ id: c.id, name: c.name, description: c.description, commissionRate: String(c.commissionRate) })}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon-sm" aria-label="Delete" onClick={() => setRemove(c.id)}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {c.subcategories.map((s) => editSub?.id === s.id ? (
                  <span key={s.id} className="inline-flex items-center gap-1">
                    <Input autoFocus value={editSub.value} onChange={(e) => setEditSub({ ...editSub, value: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") saveSub(); if (e.key === "Escape") setEditSub(null); }} className="h-7 w-32 text-xs" />
                    <Button size="icon-sm" variant="ghost" onClick={saveSub} aria-label="Save"><Check className="h-4 w-4" /></Button>
                  </span>
                ) : (
                  <span key={s.id} className="group inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 py-1 pl-3 pr-1.5 text-xs font-medium">
                    <button onClick={() => setEditSub({ cat: c.id, id: s.id, value: s.name })} className="hover:text-primary" title="Rename">{s.name}</button>
                    <button onClick={() => update(c.id, (x) => ({ ...x, subcategories: x.subcategories.filter((y) => y.id !== s.id) }))} aria-label={`Remove ${s.name}`} className="rounded-full p-0.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                <span className="inline-flex items-center gap-1">
                  <Input value={newSub[c.id] ?? ""} onChange={(e) => setNewSub((n) => ({ ...n, [c.id]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && addSub(c)} placeholder="Add subcategory" className="h-7 w-36 text-xs" />
                  <Button size="icon-sm" variant="outline" onClick={() => addSub(c)} aria-label="Add subcategory"><Plus className="h-4 w-4" /></Button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{draft?.id ? "Edit category" : "New category"}</DialogTitle><DialogDescription>Customers see the name and description when browsing.</DialogDescription></DialogHeader>
          {draft && <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="cn">Name</Label><Input id="cn" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="cd">Description</Label><Textarea id="cd" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="cr">Commission rate (%)</Label><Input id="cr" type="number" min={0} max={50} value={draft.commissionRate} onChange={(e) => setDraft({ ...draft, commissionRate: e.target.value })} /></div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button onClick={save}>{draft?.id ? "Save changes" : "Create category"}</Button></DialogFooter>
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
