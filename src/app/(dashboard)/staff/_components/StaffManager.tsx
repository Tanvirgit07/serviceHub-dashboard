"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Power, ShieldCheck, ShieldOff, UserPlus, Users } from "lucide-react";
import { AdminPage, PageHeader, PersonCell, StatCard, StatusBadge } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pick, Pills, Toolbar } from "../../_components/kit-a";
import { stripHtml } from "@/lib/richText";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { AdminUser } from "@/data/adminUsersData";
import { useAdminUsers, useRoles } from "@/data/adminUsersStore";
import { fmtDateTime } from "@/data/format";

export default function StaffManager() {
  const [users, setUsers] = useAdminUsers();
  const [roles] = useRoles();
  const [dialog, setDialog] = useState<null | { mode: "invite" } | { mode: "edit"; user: AdminUser }>(null);
  const [toggle, setToggle] = useState<AdminUser | null>(null);
  const [form, setForm] = useState({ name: "", email: "", roleId: "support" });
  const [statusTab, setStatusTab] = useState<"all" | "ACTIVE" | "INACTIVE" | "INVITED">("all");
  const shown = statusTab === "all" ? users : users.filter((u) => u.status === statusTab);
  const countOf = (st: string) => users.filter((u) => u.status === st).length;
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id;

  const openInvite = () => { setForm({ name: "", email: "", roleId: "support" }); setDialog({ mode: "invite" }); };
  const openEdit = (user: AdminUser) => { setForm({ name: user.name, email: user.email, roleId: user.roleId }); setDialog({ mode: "edit", user }); };

  const save = () => {
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) return toast.error("Enter a name and a valid email");
    if (dialog?.mode === "invite") {
      if (users.some((u) => u.email.toLowerCase() === form.email.toLowerCase())) return toast.error("That email already exists");
      setUsers([...users, { id: `adm-${Date.now()}`, name: form.name.trim(), email: form.email.trim(), roleId: form.roleId, status: "INVITED", twoFA: false, lastLogin: "", createdAt: "2026-11-26", avatar: "" }]);
      toast.success(`Invitation sent to ${form.email}`);
    } else if (dialog?.mode === "edit") {
      setUsers(users.map((u) => (u.id === dialog.user.id ? { ...u, name: form.name.trim(), email: form.email.trim(), roleId: form.roleId } : u)));
      toast.success("Admin user updated");
    }
    setDialog(null);
  };

  const columns: Column<AdminUser>[] = [
    { key: "name", header: "Admin user", sortable: true, value: (r) => r.name, render: (r) => <PersonCell name={r.name} sub={r.email} avatar={r.avatar || undefined} /> },
    { key: "role", header: "Role", sortable: true, value: (r) => roleName(r.roleId), render: (r) => <Badge variant={r.roleId === "super_admin" ? "purple" : "info"}>{roleName(r.roleId)}</Badge> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status === "INVITED" ? "PENDING" : r.status} label={r.status === "INVITED" ? "Invited" : undefined} /> },
    { key: "2fa", header: "2FA", className: "hidden md:table-cell", render: (r) => r.twoFA ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"><ShieldCheck className="h-4 w-4" />Enabled</span> : <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><ShieldOff className="h-4 w-4" />Off</span> },
    { key: "login", header: "Last login", sortable: true, value: (r) => r.lastLogin, className: "hidden lg:table-cell", render: (r) => <span className="text-muted-foreground">{r.lastLogin ? fmtDateTime(r.lastLogin) : "Never"}</span> },
    { key: "actions", header: "", align: "right", render: (r) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl" onClick={() => openEdit(r)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl" disabled={r.roleId === "super_admin"} onClick={() => setToggle(r)} aria-label="Toggle active"><Power className={`h-4 w-4 ${r.status === "INACTIVE" ? "text-emerald-600" : "text-rose-600"}`} /></Button>
      </div>) },
  ];
  const filters: FilterDef<AdminUser>[] = [
    { key: "role", label: "Role", get: (r) => r.roleId, options: roles.map((r) => ({ value: r.id, label: r.name })) },
  ];

  return (
    <AdminPage>
      <PageHeader title="Admin users" description="People who can sign in to this console." actions={<Button className="h-11 gap-2 rounded-xl px-5" onClick={openInvite}><UserPlus className="h-4 w-4" />Invite admin</Button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total admins" value={users.length} icon={Users} />
        <StatCard label="Active" value={users.filter((u) => u.status === "ACTIVE").length} icon={ShieldCheck} tone="emerald" />
        <StatCard label="2FA enabled" value={`${users.filter((u) => u.twoFA).length}/${users.length}`} icon={ShieldCheck} tone="violet" />
      </div>
      <Toolbar>
        <Pills value={statusTab} onChange={setStatusTab} items={[{ value: "all", label: "All", count: users.length }, { value: "ACTIVE", label: "Active", count: countOf("ACTIVE") }, { value: "INACTIVE", label: "Inactive", count: countOf("INACTIVE") }, { value: "INVITED", label: "Invited", count: countOf("INVITED") }]} />
        <p className="text-sm text-muted-foreground">Showing <span className="font-bold text-foreground">{shown.length}</span> of {users.length}</p>
      </Toolbar>
      <DataTable rows={shown} columns={columns} filters={filters} searchPlaceholder="Search admins…" searchText={(r) => `${r.name} ${r.email} ${roleName(r.roleId)}`} />

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="rounded-3xl sm:max-w-lg">
          <DialogHeader><DialogTitle>{dialog?.mode === "invite" ? "Invite admin user" : "Edit admin user"}</DialogTitle><DialogDescription>{dialog?.mode === "invite" ? "They will receive an email invitation to set a password." : "Update name, email or role."}</DialogDescription></DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2"><Label className="text-sm font-semibold">Full name</Label><Input className="h-12 rounded-xl" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Email</Label><Input className="h-12 rounded-xl" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Role</Label><Pick label="Role" value={form.roleId} onChange={(v) => setForm({ ...form, roleId: v })} options={roles.map((r) => ({ value: r.id, label: r.name }))} />
              <p className="text-xs text-muted-foreground">{stripHtml(roles.find((r) => r.id === form.roleId)?.description)}</p></div>
          </div>
          <DialogFooter><Button variant="outline" className="h-11 rounded-xl" onClick={() => setDialog(null)}>Cancel</Button><Button className="h-11 rounded-xl px-6" onClick={save}>{dialog?.mode === "invite" ? "Send invite" : "Save changes"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={toggle !== null} onOpenChange={(o) => !o && setToggle(null)} destructive={toggle?.status !== "INACTIVE"}
        title={toggle?.status === "INACTIVE" ? "Reactivate this admin?" : "Deactivate this admin?"} description={toggle?.status === "INACTIVE" ? "They will be able to sign in again." : "They will be signed out and unable to access the console."}
        confirmLabel={toggle?.status === "INACTIVE" ? "Reactivate" : "Deactivate"}
        onConfirm={() => { if (!toggle) return; setUsers(users.map((u) => (u.id === toggle.id ? { ...u, status: toggle.status === "INACTIVE" ? "ACTIVE" : "INACTIVE" } : u))); toast.success("Admin user updated"); }} />
    </AdminPage>
  );
}
