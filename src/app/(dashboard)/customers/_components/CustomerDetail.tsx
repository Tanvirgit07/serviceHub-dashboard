"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, CheckCircle2, Mail, MapPin, MessageSquare, Phone, Plus, Trash2, X } from "lucide-react";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, ShoppingBag, Wallet, CalendarClock } from "lucide-react";
import { getCustomer, getService, ordersOfCustomer, type Order, type UserStatus } from "@/data/adminData";
import { usePatches, usePersistedState } from "@/data/adminUsersStore";

export default function CustomerDetail({ id }: { id: string }) {
  const base = getCustomer(id);
  const { patches, patch } = usePatches<{ status: UserStatus | "DELETED" }>("sh_customer_patches_v1");
  const [notes, setNotes] = usePersistedState<string[]>(`sh_customer_notes_${id}`, ["Prefers morning slots.", "Called support about a late arrival (resolved)."]);
  const [draft, setDraft] = useState("");
  const [dialog, setDialog] = useState<null | "suspend" | "activate" | "delete">(null);

  if (!base) return <AdminPage><EmptyState icon={Users} title="Customer not found" description="This customer does not exist or was removed." /><Button asChild variant="outline"><Link href="/customers">Back to customers</Link></Button></AdminPage>;

  const status = (patches[id]?.status ?? base.status) as UserStatus | "DELETED";
  const orders = ordersOfCustomer(id);
  const completed = orders.filter((o) => o.status === "COMPLETED").length;

  const cols: Column<Order>[] = [
    { key: "n", header: "Order", value: (r) => r.number, sortable: true, render: (r) => <span className="whitespace-nowrap font-semibold text-primary">{r.number}</span> },
    { key: "s", header: "Service", render: (r) => <span className="line-clamp-1 text-muted-foreground">{getService(r.serviceId)?.title}</span> },
    { key: "d", header: "Date", value: (r) => r.createdAt, sortable: true, render: (r) => shortDate(r.createdAt) },
    { key: "a", header: "Amount", value: (r) => r.amount, align: "right", sortable: true, render: (r) => money(r.amount) },
    { key: "st", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  const timeline = [
    { t: "Account created", d: base.joinedAt },
    ...(orders[0] ? [{ t: `Placed order ${orders[0].number}`, d: orders[0].createdAt }] : []),
    { t: "Last active on the platform", d: base.lastActive },
  ].sort((a, b) => b.d.localeCompare(a.d));

  const addresses = [
    { label: "Home", line: `House ${base.orders + 10}, Road 11, Banani, ${base.city}` },
    { label: "Office", line: `Level 7, Gulshan Avenue, ${base.city}` },
  ];

  return (
    <AdminPage>
      <PageHeader back={{ href: "/customers", label: "All customers" }} title={base.name} description={`Customer ${base.id} · joined ${shortDate(base.joinedAt)}`}
        actions={status === "DELETED" ? null : (
          <>
            <Button variant="outline" size="sm" onClick={() => toast.success(`Message sent to ${base.name}`)}><MessageSquare className="h-4 w-4" />Message</Button>
            {status === "SUSPENDED" ? <Button size="sm" onClick={() => setDialog("activate")}><CheckCircle2 className="h-4 w-4" />Activate</Button>
              : <Button variant="outline" size="sm" onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
            <Button variant="destructive" size="sm" onClick={() => setDialog("delete")}><Trash2 className="h-4 w-4" />Delete</Button>
          </>
        )} />

      {status === "DELETED" && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 text-sm text-rose-700 dark:text-rose-400">This customer account was deleted. It is hidden from the customer list.</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-1">
          <div className="flex items-center justify-between"><PersonCell name={base.name} sub={base.id} avatar={base.avatar} /><StatusBadge status={status === "DELETED" ? "INACTIVE" : status} /></div>
          <div className="mt-5 space-y-3 text-sm">
            <p className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" />{base.email}</p>
            <p className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />{base.phone}</p>
            <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" />{base.city}, Bangladesh</p>
          </div>
          <div className="mt-5 border-t border-border/70 pt-4"><DetailList items={[{ label: "Joined", value: shortDate(base.joinedAt) }, { label: "Last active", value: shortDate(base.lastActive) }]} /></div>
        </Panel>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Orders" value={base.orders} icon={ShoppingBag} />
            <StatCard label="Total spent" value={money(base.spent)} icon={Wallet} tone="emerald" />
            <StatCard label="Completed (recent)" value={completed} icon={CalendarClock} tone="violet" />
          </div>
          <Panel title="Saved addresses">
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.map((a) => (<div key={a.label} className="rounded-xl border border-border p-3"><p className="text-xs font-bold uppercase tracking-wide text-primary">{a.label}</p><p className="mt-1 text-sm text-muted-foreground">{a.line}</p></div>))}
            </div>
          </Panel>
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">Order history</h3>
        <DataTable rows={orders} columns={cols} pageSize={5} rowHref={(r) => `/orders/${r.id}`} searchPlaceholder="Search orders…" searchText={(r) => `${r.number} ${getService(r.serviceId)?.title ?? ""}`} empty="No orders yet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Activity timeline">
          <ol className="relative space-y-4 border-l border-border pl-5">
            {timeline.map((t) => (<li key={t.t + t.d} className="relative"><span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background" /><p className="text-sm font-medium">{t.t}</p><p className="text-xs text-muted-foreground">{shortDate(t.d)}</p></li>))}
          </ol>
        </Panel>
        <Panel title="Internal notes" description="Only visible to admin staff">
          <div className="flex gap-2">
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a note…" onKeyDown={(e) => { if (e.key === "Enter" && draft.trim()) { setNotes([draft.trim(), ...notes]); setDraft(""); } }} />
            <Button size="icon" onClick={() => { if (draft.trim()) { setNotes([draft.trim(), ...notes]); setDraft(""); toast.success("Note added"); } }} aria-label="Add note"><Plus className="h-4 w-4" /></Button>
          </div>
          <ul className="mt-4 space-y-2">
            {notes.map((n, i) => (<li key={n + i} className="flex items-start justify-between gap-2 rounded-xl bg-muted/50 p-3 text-sm"><span>{n}</span><button className="text-muted-foreground hover:text-destructive" onClick={() => setNotes(notes.filter((_, j) => j !== i))} aria-label="Remove note"><X className="h-4 w-4" /></button></li>))}
            {notes.length === 0 && <p className="text-xs text-muted-foreground">No notes yet.</p>}
          </ul>
        </Panel>
      </div>

      <ConfirmDialog open={dialog === "suspend"} onOpenChange={(o) => !o && setDialog(null)} destructive withReason title="Suspend this customer?" description="They will be blocked from booking until reactivated." confirmLabel="Suspend"
        onConfirm={() => { patch(id, { status: "SUSPENDED" }); toast.success("Customer suspended"); }} />
      <ConfirmDialog open={dialog === "activate"} onOpenChange={(o) => !o && setDialog(null)} title="Activate this customer?" confirmLabel="Activate"
        onConfirm={() => { patch(id, { status: "ACTIVE" }); toast.success("Customer activated"); }} />
      <ConfirmDialog open={dialog === "delete"} onOpenChange={(o) => !o && setDialog(null)} destructive withReason title="Delete this customer?" description="This hides the account from the platform. This action is logged." confirmLabel="Delete"
        onConfirm={() => { patch(id, { status: "DELETED" }); toast.success("Customer deleted"); }} />
    </AdminPage>
  );
}
