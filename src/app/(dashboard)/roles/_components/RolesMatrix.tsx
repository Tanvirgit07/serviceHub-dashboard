"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Lock, Plus, RefreshCw, Save, ShieldOff, Trash2, Users } from "lucide-react";
import { AdminPage, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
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
import { ACTIONS, MODULES, type ActionName, type ModuleName } from "@/data/adminUsersData";
import { useAdminUsers } from "@/data/adminUsersStore";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { apiErrorMessage, useRoleList, useRoleMutations } from "@/features/roles/hooks";
import type { RoleView } from "@/features/roles/adapter";
import { cn } from "@/lib/utils";

export default function RolesMatrix() {
  const { roles, isLoading, error, refetch, setDummy } = useRoleList();
  const mutations = useRoleMutations();
  const [dummyUsers] = useAdminUsers(); // only used for member counts when the backend flag is off
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState<RoleView | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", copyFrom: "" });
  const [removing, setRemoving] = useState(false);

  const defaultActive = (roles.find((r) => r.key === "admin") ?? roles[0])?.id ?? "";
  const defaultCopy = (roles.find((r) => r.key === "support") ?? roles[0])?.id ?? "";
  const saved = roles.find((r) => r.id === activeId) ?? roles.find((r) => r.id === defaultActive) ?? roles[0];
  const busy = mutations.create.isPending || mutations.updatePermissions.isPending || mutations.remove.isPending;

  const fail = (e: unknown) => toast.error(apiErrorMessage(e));

  if (USE_BACKEND_USERS && isLoading) {
    return (
      <AdminPage>
        <PageHeader title="Staff & permissions" description="Define what each role can see and do across the console." />
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2 rounded-md border border-border/70 bg-card p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-10 w-full animate-pulse rounded-md bg-muted" />
            ))}
          </div>
          <div className="space-y-4 rounded-md border border-border/70 bg-card p-6">
            <div className="h-6 w-48 animate-pulse rounded bg-muted" />
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 w-full animate-pulse rounded-md bg-muted/50" />
              ))}
            </div>
          </div>
        </div>
      </AdminPage>
    );
  }
  if ((USE_BACKEND_USERS && error) || !saved) {
    return (
      <AdminPage>
        <PageHeader title="Staff & permissions" description="Define what each role can see and do across the console." />
        <EmptyState icon={ShieldOff} title="Could not load roles" description={error ? apiErrorMessage(error) : "No roles found."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => void refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const role = draft && draft.id === saved.id ? draft : saved;
  const locked = role.key === "super_admin";
  const dirty = !!draft && draft.id === saved.id && JSON.stringify(draft.permissions) !== JSON.stringify(saved.permissions);
  const countFor = (r: RoleView) => (USE_BACKEND_USERS ? r.userCount ?? 0 : dummyUsers.filter((u) => u.roleId === r.id).length);

  const toggle = (m: ModuleName, a: ActionName) => {
    if (locked) return;
    setDraft({ ...role, permissions: { ...role.permissions, [m]: { ...role.permissions[m], [a]: !role.permissions[m][a] } } });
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
    const copyId = form.copyFrom || defaultCopy;

    if (USE_BACKEND_USERS) {
      const description = stripHtml(form.description) ? form.description.trim() : "Custom role";
      mutations.create.mutate({ name: form.name.trim(), description, copyFromId: copyId }, {
        onSuccess: (r) => { setCreating(false); setForm({ name: "", description: "", copyFrom: "" }); select(r.id); toast.success("Role created"); },
        onError: fail,
      });
      return;
    }

    const src = roles.find((r) => r.id === copyId) ?? roles[0];
    const id = form.name.trim().toLowerCase().replace(/\s+/g, "_") + "_" + Date.now().toString().slice(-4);
    setDummy([...roles.map(({ key: _key, userCount: _count, ...r }) => r), { id, name: form.name.trim(), description: stripHtml(form.description) ? form.description.trim() : "Custom role", system: false, permissions: JSON.parse(JSON.stringify(src.permissions)) }]);
    setCreating(false); setForm({ name: "", description: "", copyFrom: "" }); select(id); toast.success("Role created");
  };

  const savePermissions = () => {
    if (USE_BACKEND_USERS) {
      mutations.updatePermissions.mutate({ id: role.id, permissions: role.permissions }, {
        onSuccess: () => { setDraft(null); toast.success(`${role.name} permissions saved`); },
        onError: fail,
      });
      return;
    }
    setDummy(roles.map(({ key: _key, userCount: _count, ...r }) => (r.id === role.id ? { ...r, permissions: role.permissions } : r)));
    setDraft(null);
    toast.success(`${role.name} permissions saved`);
  };

  const confirmRemove = () => {
    if (USE_BACKEND_USERS) {
      mutations.remove.mutate(role.id, { onSuccess: () => { select(""); toast.success("Role deleted"); }, onError: fail });
      return;
    }
    if (countFor(role) > 0) return toast.error("Reassign users before deleting this role");
    setDummy(roles.filter((r) => r.id !== role.id).map(({ key: _key, userCount: _count, ...r }) => r));
    select("admin");
    toast.success("Role deleted");
  };

  return (
    <AdminPage>
      <PageHeader title="Staff & permissions" description="Define what each role can see and do across the console."
        actions={<Button className="h-11 gap-2 rounded-md px-5" onClick={() => { setForm({ name: "", description: "", copyFrom: "" }); setCreating(true); }}><Plus className="h-4 w-4" />Create role</Button>} />
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-3">
          {roles.map((r) => (
            <button key={r.id} onClick={() => select(r.id)} className={cn("w-full rounded-md border p-5 text-left transition-all hover:-translate-y-0.5", r.id === saved.id ? "border-primary bg-primary/5 shadow-sm" : "border-border/70 bg-card hover:border-primary/40")}>
              <div className="flex items-center justify-between gap-2"><p className="text-base font-bold">{r.name}</p>{r.system ? <Badge variant="muted"><Lock className="h-3 w-3" />System</Badge> : <Badge variant="info">Custom</Badge>}</div>
              <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{stripHtml(r.description)}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Users className="h-3.5 w-3.5" />{countFor(r)} {countFor(r) === 1 ? "user" : "users"}</p>
            </button>
          ))}
        </div>

        <Panel title={`${role.name} permissions`} description={locked ? "Super Admin always has full access and cannot be edited." : "Toggle what this role can do per module."} bodyClassName="p-0"
          action={<div className="flex gap-2">
            {!role.system && <Button variant="outline" className="h-10 gap-2 rounded-md" disabled={busy} onClick={() => setRemoving(true)}><Trash2 className="h-4 w-4" />Delete</Button>}
            <Button className="h-10 gap-2 rounded-md px-5" disabled={!dirty || busy} onClick={savePermissions}>{mutations.updatePermissions.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save changes</Button>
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
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader><DialogTitle>Create role</DialogTitle><DialogDescription>Start from an existing role and adjust permissions afterwards.</DialogDescription></DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2"><Label className="text-sm font-semibold">Role name</Label><Input className="h-12 rounded-md" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Operations Lead" /></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Description</Label><RichTextEditor value={form.description} onChange={(v) => setForm({ ...form, description: v })} placeholder="What can this role do?" minHeight={120} /></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Copy permissions from</Label><Pick label="Copy permissions from" value={form.copyFrom || defaultCopy} onChange={(v) => setForm({ ...form, copyFrom: v })} options={roles.map((r) => ({ value: r.id, label: r.name }))} /></div>
          </div>
          <DialogFooter><Button variant="outline" className="h-11 rounded-md" onClick={() => setCreating(false)}>Cancel</Button><Button className="h-11 gap-2 rounded-md px-6" disabled={busy} onClick={create}>{mutations.create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Create role</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={removing} onOpenChange={setRemoving} destructive title={`Delete ${role.name}?`} description={countFor(role) > 0 ? `${countFor(role)} users currently have this role. Reassign them first.` : "This custom role will be removed."} confirmLabel="Delete role"
        onConfirm={confirmRemove} />
    </AdminPage>
  );
}
