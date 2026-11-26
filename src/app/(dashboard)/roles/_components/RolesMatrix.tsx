"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lock, Plus, Save, Trash2, Users } from "lucide-react";
import { AdminPage, PageHeader, Panel } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { stripHtml } from "@/lib/richText";
import { Pick } from "../../_components/kit-a";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ACTIONS, MODULES, type ActionName, type ModuleName, type Role } from "@/data/adminUsersData";
import { useAdminUsers, useRoles } from "@/data/adminUsersStore";
import { cn } from "@/lib/utils";

export default function RolesMatrix() {
  const [roles, setRoles] = useRoles();
  const [users] = useAdminUsers();
  const [activeId, setActiveId] = useState("admin");
  const [draft, setDraft] = useState<Role | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", copyFrom: "support" });
  const [removing, setRemoving] = useState(false);

  const saved = roles.find((r) => r.id === activeId) ?? roles[0];
  const role = draft && draft.id === saved.id ? draft : saved;
  const locked = role.id === "super_admin";
  const dirty = !!draft && draft.id === saved.id && JSON.stringify(draft.permissions) !== JSON.stringify(saved.permissions);
  const countFor = (id: string) => users.filter((u) => u.roleId === id).length;

  const toggle = (m: ModuleName, a: ActionName) => {
    if (locked) return;
    const next: Role = { ...role, permissions: { ...role.permissions, [m]: { ...role.permissions[m], [a]: !role.permissions[m][a] } } };
    setDraft(next);
  };
  const setColumn = (a: ActionName, v: boolean) => {
    if (locked) return;
    const perms = { ...role.permissions };
    MODULES.forEach((m) => { perms[m] = { ...perms[m], [a]: v }; });
    setDraft({ ...role, permissions: perms });
  };
  const select = (id: string) => { setActiveId(id); setDraft(null); };

  const create = () => {
    if (!form.name.trim()) return toast.error("Role name is required");
    const src = roles.find((r) => r.id === form.copyFrom) ?? roles[0];
    const id = form.name.trim().toLowerCase().replace(/\s+/g, "_") + "_" + Date.now().toString().slice(-4);
    setRoles([...roles, { id, name: form.name.trim(), description: stripHtml(form.description) ? form.description.trim() : "Custom role", system: false, permissions: JSON.parse(JSON.stringify(src.permissions)) }]);
    setCreating(false); setForm({ name: "", description: "", copyFrom: "support" }); select(id); toast.success("Role created");
  };

  return (
    <AdminPage>
      <PageHeader title="Staff & permissions" description="Define what each role can see and do across the console."
        actions={<Button className="h-11 gap-2 rounded-xl px-5" onClick={() => setCreating(true)}><Plus className="h-4 w-4" />Create role</Button>} />
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-3">
          {roles.map((r) => (
            <button key={r.id} onClick={() => select(r.id)} className={cn("w-full rounded-3xl border p-5 text-left shadow-2xs transition-all hover:-translate-y-0.5", r.id === saved.id ? "border-primary bg-primary/5 shadow-sm" : "border-border/70 bg-card hover:border-primary/40")}>
              <div className="flex items-center justify-between gap-2"><p className="text-base font-bold">{r.name}</p>{r.system ? <Badge variant="muted"><Lock className="h-3 w-3" />System</Badge> : <Badge variant="info">Custom</Badge>}</div>
              <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{stripHtml(r.description)}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Users className="h-3.5 w-3.5" />{countFor(r.id)} {countFor(r.id) === 1 ? "user" : "users"}</p>
            </button>
          ))}
        </div>

        <Panel title={`${role.name} permissions`} description={locked ? "Super Admin always has full access and cannot be edited." : "Toggle what this role can do per module."} bodyClassName="p-0"
          action={<div className="flex gap-2">
            {!role.system && <Button variant="outline" className="h-10 gap-2 rounded-xl" onClick={() => setRemoving(true)}><Trash2 className="h-4 w-4" />Delete</Button>}
            <Button className="h-10 gap-2 rounded-xl px-5" disabled={!dirty} onClick={() => { setRoles(roles.map((r) => (r.id === role.id ? role : r))); setDraft(null); toast.success(`${role.name} permissions saved`); }}><Save className="h-4 w-4" />Save changes</Button>
          </div>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-6 py-4 text-left font-semibold">Module</th>
                {ACTIONS.map((a) => (<th key={a} className="px-3 py-4 text-center font-semibold"><button disabled={locked} className="uppercase hover:text-foreground disabled:cursor-default" onClick={() => setColumn(a, !MODULES.every((m) => role.permissions[m][a]))}>{a}</button></th>))}
              </tr></thead>
              <tbody>
                {MODULES.map((m) => (
                  <tr key={m} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                    <td className="px-6 py-4 text-sm font-semibold">{m}</td>
                    {ACTIONS.map((a) => (<td key={a} className="px-3 py-4 text-center"><Checkbox className="size-5 rounded-md" checked={role.permissions[m][a]} disabled={locked} onCheckedChange={() => toggle(m, a)} aria-label={`${role.name} ${a} ${m}`} /></td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="rounded-3xl sm:max-w-xl">
          <DialogHeader><DialogTitle>Create role</DialogTitle><DialogDescription>Start from an existing role and adjust permissions afterwards.</DialogDescription></DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2"><Label className="text-sm font-semibold">Role name</Label><Input className="h-12 rounded-xl" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Operations Lead" /></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Description</Label><RichTextEditor value={form.description} onChange={(v) => setForm({ ...form, description: v })} placeholder="What can this role do?" minHeight={120} /></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Copy permissions from</Label><Pick label="Copy permissions from" value={form.copyFrom} onChange={(v) => setForm({ ...form, copyFrom: v })} options={roles.map((r) => ({ value: r.id, label: r.name }))} /></div>
          </div>
          <DialogFooter><Button variant="outline" className="h-11 rounded-xl" onClick={() => setCreating(false)}>Cancel</Button><Button className="h-11 rounded-xl px-6" onClick={create}>Create role</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={removing} onOpenChange={setRemoving} destructive title={`Delete ${role.name}?`} description={countFor(role.id) > 0 ? `${countFor(role.id)} users currently have this role. Reassign them first.` : "This custom role will be removed."} confirmLabel="Delete role"
        onConfirm={() => { if (countFor(role.id) > 0) return toast.error("Reassign users before deleting this role"); setRoles(roles.filter((r) => r.id !== role.id)); select("admin"); toast.success("Role deleted"); }} />
    </AdminPage>
  );
}
