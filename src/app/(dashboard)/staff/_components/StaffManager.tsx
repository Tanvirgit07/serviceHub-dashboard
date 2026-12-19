"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Clock, Copy, Link2, Loader2, Pencil, Power, RefreshCw, ShieldCheck, ShieldOff, Trash2, UserPlus, Users } from "lucide-react";
import { AdminPage, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pick, Pills, Toolbar } from "../../_components/kit-a";
import { stripHtml } from "@/lib/richText";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtDateTime } from "@/data/format";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { apiErrorMessage, useRoleList } from "@/features/roles/hooks";
import { useStaffList, useStaffMutations } from "@/features/staff/hooks";
import { inviteLink, isSuperAdmin, type AdminUserView } from "@/features/staff/adapter";

export default function StaffManager() {
  const { users, isLoading, error, refetch, dummy, setDummy } = useStaffList();
  const { roles, isLoading: rolesLoading } = useRoleList();
  const m = useStaffMutations();
  const [dialog, setDialog] = useState<null | { mode: "invite" } | { mode: "edit"; user: AdminUserView }>(null);
  const [toggle, setToggle] = useState<AdminUserView | null>(null);
  const [removing, setRemoving] = useState<AdminUserView | null>(null);
  const [invite, setInvite] = useState<{ email: string; token: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", roleId: "" });
  const [statusTab, setStatusTab] = useState<"all" | "ACTIVE" | "INACTIVE" | "INVITED">("all");

  const defaultRoleId = (roles.find((r) => r.key === "support") ?? roles[0])?.id ?? "";
  const shown = statusTab === "all" ? users : users.filter((u) => u.status === statusTab);
  const countOf = (st: string) => users.filter((u) => u.status === st).length;
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id;
  const busy = m.invite.isPending || m.update.isPending || m.remove.isPending || m.resendInvite.isPending;

  const openInvite = () => { setForm({ name: "", email: "", roleId: defaultRoleId }); setDialog({ mode: "invite" }); };
  const openEdit = (user: AdminUserView) => { setForm({ name: user.name, email: user.email, roleId: user.roleId }); setDialog({ mode: "edit", user }); };

  const showInvite = (email: string, token?: string) => { if (token) { setCopied(false); setInvite({ email, token }); } };
  const fail = (e: unknown) => toast.error(apiErrorMessage(e));

  const save = () => {
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) return toast.error("Enter a name and a valid email");
    if (!form.roleId) return toast.error("Choose a role");

    if (USE_BACKEND_USERS) {
      if (dialog?.mode === "invite") {
        m.invite.mutate({ name: form.name.trim(), email: form.email.trim(), roleId: form.roleId }, {
          onSuccess: (r) => { toast.success(`Invitation created for ${form.email}`); setDialog(null); showInvite(form.email, r.inviteToken); },
          onError: fail,
        });
      } else if (dialog?.mode === "edit") {
        m.update.mutate({ id: dialog.user.id, name: form.name.trim(), roleId: form.roleId }, {
          onSuccess: () => { toast.success("Admin user updated"); setDialog(null); },
          onError: fail,
        });
      }
      return;
    }

    if (dialog?.mode === "invite") {
      if (dummy.some((u) => u.email.toLowerCase() === form.email.toLowerCase())) return toast.error("That email already exists");
      setDummy([...dummy, { id: `adm-${Date.now()}`, name: form.name.trim(), email: form.email.trim(), roleId: form.roleId, status: "INVITED", twoFA: false, lastLogin: "", createdAt: "2026-11-26", avatar: "" }]);
      toast.success(`Invitation sent to ${form.email}`);
    } else if (dialog?.mode === "edit") {
      setDummy(dummy.map((u) => (u.id === dialog.user.id ? { ...u, name: form.name.trim(), email: form.email.trim(), roleId: form.roleId } : u)));
      toast.success("Admin user updated");
    }
    setDialog(null);
  };

  const confirmToggle = () => {
    if (!toggle) return;
    const next = toggle.status === "INACTIVE" ? "ACTIVE" : "INACTIVE";
    if (USE_BACKEND_USERS) {
      m.update.mutate({ id: toggle.id, status: next }, { onSuccess: () => toast.success(next === "ACTIVE" ? "Admin reactivated" : "Admin deactivated"), onError: fail });
      return;
    }
    setDummy(dummy.map((u) => (u.id === toggle.id ? { ...u, status: next } : u)));
    toast.success("Admin user updated");
  };

  const resend = (u: AdminUserView) =>
    m.resendInvite.mutate(u.id, { onSuccess: (r) => { toast.success("New invitation created"); showInvite(u.email, r.inviteToken); }, onError: fail });

  const copyLink = async () => {
    if (!invite) return;
    try { await navigator.clipboard.writeText(inviteLink(invite.token)); setCopied(true); toast.success("Invite link copied"); } catch { toast.error("Could not copy — select the link and copy it manually"); }
  };

  const columns: Column<AdminUserView>[] = [
    { key: "name", header: "Admin user", sortable: true, value: (r) => r.name, render: (r) => <PersonCell name={r.name} sub={r.email} avatar={r.avatar || undefined} /> },
    { key: "role", header: "Role", sortable: true, value: (r) => roleName(r.roleId), render: (r) => <Badge variant={isSuperAdmin(r) ? "purple" : "info"}>{roleName(r.roleId) || "No role"}</Badge> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status === "INVITED" ? "PENDING" : r.status} label={r.status === "INVITED" ? "Invited" : undefined} /> },
    { key: "2fa", header: "2FA", className: "hidden md:table-cell", render: (r) => r.twoFA ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"><ShieldCheck className="h-4 w-4" />Enabled</span> : <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><ShieldOff className="h-4 w-4" />Off</span> },
    { key: "login", header: "Last login", sortable: true, value: (r) => r.lastLogin, className: "hidden lg:table-cell", render: (r) => <span className="text-muted-foreground">{r.lastLogin ? fmtDateTime(r.lastLogin) : "Never"}</span> },
    { key: "actions", header: "", align: "right", render: (r) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        <Button variant="outline" size="icon" className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted" onClick={() => openEdit(r)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
        {USE_BACKEND_USERS && r.status === "INVITED" && (
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted" disabled={busy} onClick={() => resend(r)} aria-label="Resend invitation" title="Resend invitation"><RefreshCw className="h-3.5 w-3.5" /></Button>
        )}
        {!(USE_BACKEND_USERS && r.status === "INVITED") && (
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted" disabled={isSuperAdmin(r)} onClick={() => setToggle(r)} aria-label="Toggle active"><Power className={`h-3.5 w-3.5 ${r.status === "INACTIVE" ? "text-emerald-600" : "text-rose-600"}`} /></Button>
        )}
        {USE_BACKEND_USERS && (
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-md border-border/80 bg-background text-rose-600 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600" disabled={isSuperAdmin(r)} onClick={() => setRemoving(r)} aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
        )}
      </div>) },
  ];
  const filters: FilterDef<AdminUserView>[] = [
    { key: "role", label: "Role", get: (r) => r.roleId, options: roles.map((r) => ({ value: r.id, label: r.name })) },
  ];

  if (USE_BACKEND_USERS && (isLoading || rolesLoading)) {
    return (
      <AdminPage>
        <PageHeader title="Admin users" description="People who can sign in to this console." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="h-14 animate-pulse rounded-md border border-border/80 bg-card" />
        <div className="h-80 animate-pulse rounded-md border border-border/80 bg-card" />
      </AdminPage>
    );
  }
  if (USE_BACKEND_USERS && error) {
    return (
      <AdminPage>
        <PageHeader title="Admin users" description="People who can sign in to this console." />
        <EmptyState icon={ShieldOff} title="Could not load admin users" description={apiErrorMessage(error)} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => void refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  return (
    <AdminPage>
      <PageHeader title="Admin users" description="People who can sign in to this console." actions={<Button className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold" onClick={openInvite}><UserPlus className="h-4 w-4" />Invite admin</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total admins" value={users.length} icon={Users} />
        <StatCard label="Active" value={users.filter((u) => u.status === "ACTIVE").length} icon={ShieldCheck} tone="emerald" />
        <StatCard label="Pending invites" value={countOf("INVITED")} icon={Clock} tone="amber" />
        <StatCard label="2FA enabled" value={`${users.filter((u) => u.twoFA).length}/${users.length}`} icon={ShieldCheck} tone="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3" title="Recent admin logins" description="Most recently active console members">
          {users.length === 0 ? <p className="text-sm text-muted-foreground">No admin users yet.</p> : (
            <ul className="space-y-1">
              {[...users]
                .sort((a, b) => (b.lastLogin || "").localeCompare(a.lastLogin || ""))
                .slice(0, 5)
                .map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-4 rounded-md p-2.5 transition-colors hover:bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <PersonCell name={u.name} sub={u.email} avatar={u.avatar || undefined} />
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <Badge variant={isSuperAdmin(u) ? "purple" : "info"}>{roleName(u.roleId) || "No role"}</Badge>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {u.lastLogin ? fmtDateTime(u.lastLogin) : "Never"}
                      </span>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </Panel>
        <Panel className="lg:col-span-2" title="Admins by role" description="How permissions are distributed">
          {roles.length === 0 ? <p className="text-sm text-muted-foreground">No roles configured.</p> : (
            <ul className="space-y-4">
              {roles.map((r) => {
                const count = users.filter((u) => u.roleId === r.id).length;
                return (
                  <li key={r.id}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium">{r.name}</span>
                      <span className="font-bold tabular-nums">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${users.length ? (count / users.length) * 100 : 0}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Toolbar>
        <Pills value={statusTab} onChange={setStatusTab} items={[{ value: "all", label: "All", count: users.length }, { value: "ACTIVE", label: "Active", count: countOf("ACTIVE") }, { value: "INACTIVE", label: "Inactive", count: countOf("INACTIVE") }, { value: "INVITED", label: "Invited", count: countOf("INVITED") }]} />
        <p className="text-xs text-muted-foreground sm:text-sm">Showing <span className="font-bold text-foreground">{shown.length}</span> of {users.length}</p>
      </Toolbar>
      <DataTable rows={shown} columns={columns} filters={filters} searchPlaceholder="Search admins…" searchText={(r) => `${r.name} ${r.email} ${roleName(r.roleId)}`} empty="No admin users found" />

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader><DialogTitle>{dialog?.mode === "invite" ? "Invite admin user" : "Edit admin user"}</DialogTitle><DialogDescription>{dialog?.mode === "invite" ? (USE_BACKEND_USERS ? "They get an invitation link to set a password." : "They will receive an email invitation to set a password.") : USE_BACKEND_USERS ? "Update name or role. The email address cannot be changed." : "Update name, email or role."}</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label className="text-xs font-semibold">Full name</Label><Input className="h-9 rounded-md text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label className="text-xs font-semibold">Email</Label><Input className="h-9 rounded-md text-sm" type="email" value={form.email} disabled={USE_BACKEND_USERS && dialog?.mode === "edit"} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="space-y-1.5"><Label className="text-xs font-semibold">Role</Label><Pick label="Role" value={form.roleId} onChange={(v) => setForm({ ...form, roleId: v })} options={roles.map((r) => ({ value: r.id, label: r.name }))} />
              <p className="text-xs text-muted-foreground">{stripHtml(roles.find((r) => r.id === form.roleId)?.description)}</p></div>
          </div>
          <DialogFooter><Button variant="outline" className="h-9 rounded-md" onClick={() => setDialog(null)}>Cancel</Button><Button className="h-9 gap-1.5 rounded-md px-5 text-xs font-semibold" disabled={busy} onClick={save}>{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{dialog?.mode === "invite" ? (USE_BACKEND_USERS ? "Create invitation" : "Send invite") : "Save changes"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invitation link (shown only when the API returns a token — i.e. development) */}
      <Dialog open={invite !== null} onOpenChange={(o) => !o && setInvite(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader><DialogTitle>Invitation link</DialogTitle><DialogDescription>Send this link to {invite?.email}. It lets them set a password and is valid for 3 days.</DialogDescription></DialogHeader>
          <div className="flex items-center gap-2 rounded-md border border-border/70 bg-muted/30 p-3">
            <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="min-w-0 flex-1 break-all text-xs text-muted-foreground">{invite ? inviteLink(invite.token) : ""}</p>
          </div>
          <DialogFooter><Button variant="outline" className="h-9 rounded-md" onClick={() => setInvite(null)}>Close</Button><Button className="h-9 gap-1.5 rounded-md px-5 text-xs font-semibold" onClick={() => void copyLink()}>{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? "Copied" : "Copy invite link"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={toggle !== null} onOpenChange={(o) => !o && setToggle(null)} destructive={toggle?.status !== "INACTIVE"}
        title={toggle?.status === "INACTIVE" ? "Reactivate this admin?" : "Deactivate this admin?"} description={toggle?.status === "INACTIVE" ? "They will be able to sign in again." : "They will be signed out and unable to access the console."}
        confirmLabel={toggle?.status === "INACTIVE" ? "Reactivate" : "Deactivate"}
        onConfirm={confirmToggle} />

      <ConfirmDialog open={removing !== null} onOpenChange={(o) => !o && setRemoving(null)} destructive
        title="Remove this admin?" description={`${removing?.name ?? "This admin"} will lose access to the console and disappear from this list.`} confirmLabel="Remove"
        onConfirm={() => { if (!removing) return; m.remove.mutate(removing.id, { onSuccess: () => toast.success("Admin user removed"), onError: fail }); }} />
    </AdminPage>
  );
}
