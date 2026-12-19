"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ban, CheckCircle2, ChevronLeft, Clock, Hash, Loader2, Mail, MapPin, MessageSquare, Phone, Plus, Trash2, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AdminPage, DetailList, EmptyState, Panel, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, ShoppingBag, Wallet, CalendarClock } from "lucide-react";
import { getCustomer, getService, ordersOfCustomer, type Order, type UserStatus } from "@/data/adminData";
import { usePatches, usePersistedState } from "@/data/adminUsersStore";
import { USE_BACKEND_USERS } from "@/lib/backend";
import { toCustomer, toLiveOrders, type LiveOrder } from "@/features/customers/adapter";
import { useCustomerDetail, useDeleteCustomer, useSetCustomerStatus } from "@/features/customers/hooks";

const COVER = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1800&auto=format&fit=crop";

export default function CustomerDetail({ id }: { id: string }) {
  const router = useRouter();
  // Backend mode (NEXT_PUBLIC_ADMIN_BACKEND_USERS=true) reads the API; otherwise dummy data + local patches.
  const liveQ = useCustomerDetail(id);
  const statusMutation = useSetCustomerStatus();
  const deleteMutation = useDeleteCustomer();
  const base = USE_BACKEND_USERS ? (liveQ.data ? toCustomer(liveQ.data) : undefined) : getCustomer(id);
  const { patches, patch } = usePatches<{ status: UserStatus | "DELETED" }>("sh_customer_patches_v1");
  const [notes, setNotes] = usePersistedState<string[]>(`sh_customer_notes_${id}`, ["Prefers morning slots.", "Called support about a late arrival (resolved)."]);
  const [draft, setDraft] = useState("");
  const [dialog, setDialog] = useState<null | "suspend" | "activate" | "delete">(null);

  if (USE_BACKEND_USERS && liveQ.isLoading) {
    return (
      <AdminPage>
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        <div className="overflow-hidden rounded-md border border-border/80 bg-card">
          <div className="h-44 w-full animate-pulse bg-muted sm:h-52" />
          <div className="px-6 pb-6">
            <div className="-mt-6 flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="h-24 w-24 shrink-0 animate-pulse rounded-full border-4 border-card bg-muted" />
              <div className="flex-1 space-y-2 pt-2 sm:pt-7">
                <div className="h-7 w-48 animate-pulse rounded bg-muted" />
                <div className="h-4 w-72 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      </AdminPage>
    );
  }
  if (!base) return <AdminPage><EmptyState icon={Users} title="Customer not found" description="This customer does not exist or was removed." /><Button asChild variant="outline"><Link href="/customers">Back to customers</Link></Button></AdminPage>;

  const status = (patches[id]?.status ?? base.status) as UserStatus | "DELETED";
  const orders: LiveOrder[] | Order[] = USE_BACKEND_USERS && liveQ.data ? toLiveOrders(liveQ.data) : ordersOfCustomer(id);
  const completed = orders.filter((o) => o.status === "COMPLETED").length;

  const cols: Column<Order>[] = [
    { key: "n", header: "Order", value: (r) => r.number, sortable: true, render: (r) => <span className="whitespace-nowrap font-semibold text-primary">{r.number}</span> },
    { key: "s", header: "Service", render: (r) => <span className="line-clamp-1 text-muted-foreground">{(r as LiveOrder).serviceTitle ?? getService(r.serviceId)?.title}</span> },
    { key: "d", header: "Date", value: (r) => r.createdAt, sortable: true, render: (r) => shortDate(r.createdAt) },
    { key: "a", header: "Amount", value: (r) => r.amount, align: "right", sortable: true, render: (r) => money(r.amount) },
    { key: "st", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  const catMap = new Map<string, number>();
  orders.forEach((o) => { const c = getService(o.serviceId)?.category ?? "Other"; catMap.set(c, (catMap.get(c) ?? 0) + o.amount); });
  const byCategory = [...catMap.entries()].map(([name, total]) => ({ name, total })).sort((x, y) => y.total - x.total).slice(0, 5);
  const maxCat = Math.max(1, ...byCategory.map((c) => c.total));

  const timeline = [
    { t: "Account created", d: base.joinedAt },
    ...(orders[0] ? [{ t: `Placed order ${orders[0].number}`, d: orders[0].createdAt }] : []),
    { t: "Last active on the platform", d: base.lastActive },
  ].sort((a, b) => b.d.localeCompare(a.d));

  const addresses = USE_BACKEND_USERS
    ? (liveQ.data?.addresses ?? []).map((a) => ({ label: a.isDefault ? `${a.label} (default)` : a.label, line: [a.line1, a.area, a.city].filter(Boolean).join(", ") }))
    : [
        { label: "Home", line: `House ${base.orders + 10}, Road 11, Banani, ${base.city}` },
        { label: "Office", line: `Level 7, Gulshan Avenue, ${base.city}` },
      ];

  return (
    <AdminPage>
      <Link href="/customers" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />All customers</Link>

      {status === "DELETED" && <div className="rounded-md border border-rose-500/30 bg-rose-500/5 p-4 text-sm text-rose-700 dark:text-rose-400">This customer account was deleted. It is hidden from the customer list.</div>}

      {/* Hero: cover photo + avatar + identity */}
      <section className="overflow-hidden rounded-md border border-border/80 bg-card">
        <div className="relative h-44 sm:h-52">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={COVER} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
          <div className="absolute left-5 top-4 flex flex-wrap items-center gap-2">
            <span className="rounded bg-background/95 px-2.5 py-1 text-xs font-semibold backdrop-blur">Customer</span>
            <span className="inline-flex items-center gap-1 rounded bg-background/95 px-2.5 py-1 text-xs font-semibold backdrop-blur"><MapPin className="h-3.5 w-3.5 text-primary" />{base.city}</span>
          </div>
          <div className="absolute right-5 top-4 rounded bg-background/95 px-1.5 py-0.5 backdrop-blur"><StatusBadge status={status === "DELETED" ? "INACTIVE" : status} /></div>
        </div>

        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <Avatar className="h-24 w-24 shrink-0 rounded-full border-4 border-card bg-background">
                <AvatarImage src={base.avatar} alt={base.name} className="object-cover" />
                <AvatarFallback className="bg-muted text-2xl font-bold text-foreground">{base.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</AvatarFallback>
              </Avatar>
              <div className="pt-1 sm:pt-7">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{base.name}</h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                  <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-4 w-4" />Joined {shortDate(base.joinedAt)}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />Active {shortDate(base.lastActive)}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground"><Hash className="h-3.5 w-3.5 text-muted-foreground" />{base.id}</span>
                </div>
              </div>
            </div>
            {status !== "DELETED" && (
              <div className="flex flex-wrap gap-2 lg:pt-7">
                <Button variant="outline" className="h-9 gap-1.5 rounded-md px-3.5 text-xs font-semibold" onClick={() => toast.success(`Message sent to ${base.name}`)}><MessageSquare className="h-3.5 w-3.5" />Message</Button>
                {status === "SUSPENDED" ? <Button className="h-9 gap-1.5 rounded-md px-3.5 text-xs font-semibold" onClick={() => setDialog("activate")}><CheckCircle2 className="h-3.5 w-3.5" />Activate</Button>
                  : <Button variant="outline" className="h-9 gap-1.5 rounded-md px-3.5 text-xs font-semibold" onClick={() => setDialog("suspend")}><Ban className="h-3.5 w-3.5" />Suspend</Button>}
                <Button variant="outline" className="h-9 gap-1.5 rounded-md border-rose-500/40 px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setDialog("delete")}><Trash2 className="h-3.5 w-3.5" />Delete</Button>
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[{ icon: Mail, label: "Email", v: base.email, href: `mailto:${base.email}` }, { icon: Phone, label: "Phone", v: base.phone, href: `tel:${base.phone.replace(/[^+\d]/g, "")}` }, { icon: MapPin, label: "Location", v: `${base.city}, Bangladesh` }].map((c) => {
              const inner = (<>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><c.icon className="h-5 w-5" /></span>
                <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.label}</span><span className="block truncate text-sm font-semibold">{c.v}</span></span>
              </>);
              const cls = "flex items-center gap-3.5 rounded-md border border-border/70 bg-muted/20 p-4 transition-colors";
              return c.href ? <a key={c.label} href={c.href} className={`${cls} hover:border-primary/40 hover:bg-primary/5`}>{inner}</a> : <div key={c.label} className={cls}>{inner}</div>;
            })}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders" value={base.orders} icon={ShoppingBag} />
        <StatCard label="Total spent" value={money(base.spent)} icon={Wallet} tone="emerald" />
        <StatCard label="Completed (recent)" value={completed} icon={CalendarClock} tone="violet" />
        <StatCard label="Avg. order value" value={money(base.orders ? base.spent / base.orders : 0)} icon={Users} tone="amber" />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="space-y-3">
            <div className="flex items-end justify-between"><div><h3 className="text-lg font-bold tracking-tight">Order history</h3><p className="text-sm text-muted-foreground">{orders.length} recent orders</p></div></div>
            <DataTable rows={orders as Order[]} columns={cols} pageSize={5} rowHref={USE_BACKEND_USERS ? undefined : (r) => `/orders/${r.id}`} searchPlaceholder="Search orders…" searchText={(r) => `${r.number} ${getService(r.serviceId)?.title ?? ""}`} empty="No orders yet" />
          </section>

          <Panel title="Saved addresses" description="Where this customer books services">
            {addresses.length === 0 && <p className="text-sm text-muted-foreground">This customer has not saved any addresses.</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((a) => (
                <div key={a.label} className="flex items-start gap-3.5 rounded-md border border-border/70 bg-background p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><MapPin className="h-5 w-5" /></span>
                  <div><p className="text-sm font-bold">{a.label}</p><p className="mt-0.5 text-sm text-muted-foreground">{a.line}</p></div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Internal notes" description="Only visible to admin staff">
            <div className="flex gap-2">
              <Input className="h-12 rounded-md" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a note…" onKeyDown={(e) => { if (e.key === "Enter" && draft.trim()) { setNotes([draft.trim(), ...notes]); setDraft(""); } }} />
              <Button size="icon" className="h-12 w-12 shrink-0 rounded-md" onClick={() => { if (draft.trim()) { setNotes([draft.trim(), ...notes]); setDraft(""); toast.success("Note added"); } }} aria-label="Add note"><Plus className="h-4 w-4" /></Button>
            </div>
            <ul className="mt-4 space-y-2.5">
              {notes.map((n, i) => (<li key={n + i} className="flex items-start justify-between gap-3 rounded-md bg-muted/50 p-4 text-sm"><span>{n}</span><button className="text-muted-foreground hover:text-destructive" onClick={() => setNotes(notes.filter((_, j) => j !== i))} aria-label="Remove note"><X className="h-4 w-4" /></button></li>))}
              {notes.length === 0 && <p className="text-sm text-muted-foreground">No notes yet.</p>}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Account details">
            <DetailList items={[{ label: "Joined", value: shortDate(base.joinedAt) }, { label: "Last active", value: shortDate(base.lastActive) }, { label: "City", value: base.city }, { label: "Customer ID", value: base.id }]} />
          </Panel>

          <Panel title="Spending by category" description="Based on recent orders">
            {byCategory.length === 0 ? <p className="text-sm text-muted-foreground">No orders yet.</p> : (
              <ul className="space-y-4">
                {byCategory.map((c) => (
                  <li key={c.name} className="text-sm">
                    <div className="mb-1.5 flex justify-between"><span className="font-medium">{c.name}</span><span className="font-semibold">{money(c.total)}</span></div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(c.total / maxCat) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Activity timeline">
            <ol className="relative space-y-5 border-l-2 border-border pl-6">
              {timeline.map((t) => (<li key={t.t + t.d} className="relative"><span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-primary ring-4 ring-card" /><p className="text-sm font-bold">{t.t}</p><p className="text-xs text-muted-foreground">{shortDate(t.d)}</p></li>))}
            </ol>
          </Panel>
        </div>
      </div>

      <ConfirmDialog open={dialog === "suspend"} onOpenChange={(o) => !o && setDialog(null)} destructive withReason title="Suspend this customer?" description="They will be blocked from booking until reactivated." confirmLabel="Suspend"
        onConfirm={(reason) => { if (USE_BACKEND_USERS) statusMutation.mutate({ id, status: "SUSPENDED", reason }); else { patch(id, { status: "SUSPENDED" }); toast.success("Customer suspended"); } }} />
      <ConfirmDialog open={dialog === "activate"} onOpenChange={(o) => !o && setDialog(null)} title="Activate this customer?" confirmLabel="Activate"
        onConfirm={() => { if (USE_BACKEND_USERS) statusMutation.mutate({ id, status: "ACTIVE" }); else { patch(id, { status: "ACTIVE" }); toast.success("Customer activated"); } }} />
      <ConfirmDialog open={dialog === "delete"} onOpenChange={(o) => !o && setDialog(null)} destructive withReason title="Delete this customer?" description="This hides the account from the platform. This action is logged." confirmLabel="Delete"
        onConfirm={(reason) => {
          if (USE_BACKEND_USERS) deleteMutation.mutate({ id, reason }, { onSuccess: () => router.push("/customers") });
          else { patch(id, { status: "DELETED" }); toast.success("Customer deleted"); }
        }} />
    </AdminPage>
  );
}
