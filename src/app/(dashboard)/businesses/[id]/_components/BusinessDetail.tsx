"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Building2, Download, Eye, FileText, Mail, MapPin, Phone, ShieldCheck, ShoppingBag, Star, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";
import { getBusiness, getProvider, ordersOfProvider, servicesOfBusiness, TODAY, type BusinessStatus } from "@/data/adminData";
import { historyForBusiness, type HistoryEvent } from "@/data/verificationData";

type Action = "verify" | "reject" | "suspend" | "reactivate";
const TONE = { blue: "bg-primary", emerald: "bg-emerald-500", rose: "bg-rose-500", amber: "bg-amber-500" } as const;

export default function BusinessDetail({ id }: { id: string }) {
  const business = getBusiness(id);
  const [status, setStatus] = useState<BusinessStatus | null>(business?.status ?? null);
  const [history, setHistory] = useState<HistoryEvent[]>(() => (business ? historyForBusiness(business) : []));
  const [dialog, setDialog] = useState<Action | null>(null);

  if (!business || !status) {
    return <AdminPage><PageHeader title="Business not found" back={{ href: "/businesses", label: "Back to businesses" }} /><EmptyState icon={Building2} title="This business does not exist" /></AdminPage>;
  }

  const owner = getProvider(business.ownerId);
  const services = servicesOfBusiness(business.id);
  const orders = ordersOfProvider(business.ownerId);
  const revenue = orders.filter((o) => o.status === "COMPLETED").reduce((s, o) => s + o.amount, 0);
  const byStatus = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map((s) => ({ s, n: orders.filter((o) => o.status === s).length }));
  const maxN = Math.max(1, ...byStatus.map((x) => x.n));

  const apply = (a: Action, reason: string) => {
    const next: Record<Action, { st: BusinessStatus; title: string; tone: HistoryEvent["tone"]; toast: string }> = {
      verify: { st: "VERIFIED", title: "Business verified", tone: "emerald", toast: "Business verified" },
      reject: { st: "REJECTED", title: "Verification rejected", tone: "rose", toast: "Business rejected" },
      suspend: { st: "SUSPENDED", title: "Business suspended", tone: "rose", toast: "Business suspended" },
      reactivate: { st: "VERIFIED", title: "Business reactivated", tone: "emerald", toast: "Business reactivated" },
    };
    const n = next[a];
    setStatus(n.st);
    setHistory((h) => [...h, { id: `h-${Date.now()}`, title: n.title, date: TODAY, by: "You (Admin)", note: reason || undefined, tone: n.tone }]);
    toast.success(n.toast);
  };

  const dlg: Record<Action, { title: string; description: string; label: string; destructive?: boolean; reason?: boolean }> = {
    verify: { title: "Verify this business?", description: "It will be able to publish services and receive orders.", label: "Verify business" },
    reject: { title: "Reject verification?", description: "The provider will be asked to resubmit documents.", label: "Reject", destructive: true, reason: true },
    suspend: { title: "Suspend this business?", description: "All its services are hidden and new orders are blocked.", label: "Suspend", destructive: true, reason: true },
    reactivate: { title: "Reactivate this business?", description: "Services become visible again.", label: "Reactivate" },
  };

  return (
    <AdminPage>
      <PageHeader title={business.name} back={{ href: "/businesses", label: "Back to businesses" }} description={`${business.category} · ${business.city}`}
        actions={<>
          {(status === "PENDING" || status === "REJECTED") && <Button onClick={() => setDialog("verify")}><ShieldCheck className="h-4 w-4" />Verify</Button>}
          {status === "PENDING" && <Button variant="outline" onClick={() => setDialog("reject")}>Reject</Button>}
          {status === "VERIFIED" && <Button variant="destructive" onClick={() => setDialog("suspend")}>Suspend</Button>}
          {status === "SUSPENDED" && <Button onClick={() => setDialog("reactivate")}>Reactivate</Button>}
        </>} />

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
        <Avatar className="h-16 w-16"><AvatarImage src={business.logo} alt={business.name} /><AvatarFallback>{business.name[0]}</AvatarFallback></Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{business.name}</h2><StatusBadge status={status} /></div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{business.description}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{business.address}</span>
            <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{business.phone}</span>
            <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{business.email}</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Services" value={services.length} icon={Building2} />
        <StatCard label="Orders" value={orders.length} icon={ShoppingBag} tone="violet" />
        <StatCard label="Completed revenue" value={money(revenue)} icon={Wallet} tone="emerald" />
        <StatCard label="Rating" value={business.rating.toFixed(1)} icon={Star} tone="amber" hint={`${business.employees} staff`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Business information">
            <DetailList items={[
              { label: "Business ID", value: business.id }, { label: "Category", value: business.category }, { label: "Registered", value: shortDate(business.createdAt) },
              { label: "Verified on", value: business.verifiedAt ? shortDate(business.verifiedAt) : "Not verified" }, { label: "Employees", value: business.employees }, { label: "City", value: business.city },
            ]} />
          </Panel>

          <Panel title="Verification documents" description="Submitted by the business owner">
            <ul className="divide-y divide-border/60">
              {business.documents.map((d) => (
                <li key={d.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileText className="h-5 w-5" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{d.type}</p><p className="truncate text-xs text-muted-foreground">{d.name} · {d.size} · uploaded {shortDate(d.uploadedAt)}</p></div>
                  <Button variant="outline" size="icon-sm" aria-label="View" onClick={() => toast.info(`Opening ${d.name}…`)}><Eye className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon-sm" aria-label="Download" onClick={() => toast.success(`Downloading ${d.name}`)}><Download className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Services" description={`${services.length} listed`} bodyClassName="p-0">
            {services.length === 0 ? <div className="p-5"><EmptyState icon={Building2} title="No services yet" /></div> : (
              <ul className="divide-y divide-border/60">
                {services.map((s) => (
                  <li key={s.id}>
                    <Link href={`/services/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.image} alt="" className="h-11 w-11 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{s.title}</p><p className="text-xs text-muted-foreground">{money(s.price)} · {s.orders} orders</p></div>
                      <StatusBadge status={s.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Owner">
            {owner ? (<div className="space-y-3">
              <PersonCell name={owner.name} sub={owner.email} avatar={owner.avatar} />
              <p className="text-xs text-muted-foreground">{owner.phone} · {owner.jobs} jobs completed</p>
              <Button asChild variant="outline" size="sm" className="w-full"><Link href={`/providers/${owner.id}`}><Users className="h-4 w-4" />View provider profile</Link></Button>
            </div>) : <p className="text-sm text-muted-foreground">Owner not found</p>}
          </Panel>

          <Panel title="Order summary">
            <ul className="space-y-2.5">
              {byStatus.map((x) => (
                <li key={x.s} className="text-xs">
                  <div className="mb-1 flex justify-between"><span className="font-medium capitalize">{x.s.toLowerCase().replace("_", " ")}</span><span className="text-muted-foreground">{x.n}</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.n / maxN) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Verification history">
            <ol className="relative space-y-4 border-l border-border pl-5">
              {history.map((e) => (
                <li key={e.id} className="relative">
                  <span className={cn("absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-card", TONE[e.tone])} />
                  <p className="text-xs font-semibold">{e.title}</p>
                  <p className="text-[11px] text-muted-foreground">{shortDate(e.date)} · {e.by}</p>
                  {e.note && <p className="mt-1 rounded-lg bg-muted/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">{e.note}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>

      {dialog && (
        <ConfirmDialog open onOpenChange={(o) => !o && setDialog(null)} title={dlg[dialog].title} description={dlg[dialog].description}
          confirmLabel={dlg[dialog].label} destructive={dlg[dialog].destructive} withReason={dlg[dialog].reason} onConfirm={(r) => apply(dialog, r)} />
      )}
    </AdminPage>
  );
}
