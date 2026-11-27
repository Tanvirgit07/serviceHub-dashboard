"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, BadgeCheck, Building2, CalendarDays, ChevronLeft, Download, Eye, FileText, Mail, MapPin, Phone, ShieldCheck, ShoppingBag, Star, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { usePersistedState } from "@/data/adminUsersStore";
import { cn } from "@/lib/utils";
import { getBusiness, getProvider, ordersOfProvider, servicesOfBusiness, TODAY, type BusinessStatus } from "@/data/adminData";
import { historyForBusiness, type HistoryEvent } from "@/data/verificationData";
import { USE_BACKEND_BUSINESSES } from "@/lib/backend";
import BusinessDetailLive from "./BusinessDetailLive";

type Action = "verify" | "reject" | "suspend" | "reactivate";
const u = (id: string) => `https://images.unsplash.com/${id}?q=80&w=1600&auto=format&fit=crop`;
const DEFAULT_COVER = u("photo-1581578731548-c64695cc6952");
const COVERS: Record<string, string> = {
  Appliances: u("photo-1621905251189-08b45d6a269e"),
  Cleaning: u("photo-1581578731548-c64695cc6952"),
  Plumbing: u("photo-1585704032915-c3400ca199e7"),
  Electrical: u("photo-1621905252507-b35492cc74b4"),
  Painting: u("photo-1562259949-e8e7689d7828"),
  Beauty: u("photo-1560066984-138dadb4c035"),
  Gardening: u("photo-1416879595882-3373a0480b5b"),
  Moving: u("photo-1600518464441-9154a4dea21b"),
  "Pest Control": u("photo-1584622650111-993a426fbf0a"),
};
const TONE = { blue: "bg-primary", emerald: "bg-emerald-500", rose: "bg-rose-500", amber: "bg-amber-500" } as const;

function BusinessDetailDummy({ id }: { id: string }) {
  const business = getBusiness(id);
  const [status, setStatus] = useState<BusinessStatus | null>(business?.status ?? null);
  const [history, setHistory] = useState<HistoryEvent[]>(() => (business ? historyForBusiness(business) : []));
  const [dialog, setDialog] = useState<Action | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const [savedNotes, setSavedNotes] = usePersistedState<string>(`sh_business_review_notes_${id}`, "<p>Documents look consistent with the registered business name. Follow up on the trade licence expiry date next quarter.</p>");
  const [notes, setNotes] = useState<string | null>(null);
  const notesValue = notes ?? savedNotes;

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

  const cover = coverFailed ? DEFAULT_COVER : COVERS[business.category] ?? DEFAULT_COVER;
  const canVerify = status === "PENDING" || status === "REJECTED";
  const contacts = [
    { icon: MapPin, label: "Address", value: business.address },
    { icon: Phone, label: "Phone", value: business.phone, href: `tel:${business.phone.replace(/[^+\d]/g, "")}` },
    { icon: Mail, label: "Email", value: business.email, href: `mailto:${business.email}` },
  ];

  return (
    <AdminPage>
      <Link href="/businesses" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" />Back to businesses
      </Link>

      {/* Hero: cover photo + logo + identity */}
      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        <div className="relative h-56 sm:h-72 lg:h-80">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt={`${business.name} cover`} onError={() => setCoverFailed(true)} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-background/95 px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm backdrop-blur">{business.category}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm backdrop-blur"><MapPin className="h-3.5 w-3.5 text-primary" />{business.city}</span>
          </div>
          <div className="absolute right-5 top-5 rounded-full bg-background/95 px-1.5 py-1 shadow-sm backdrop-blur"><StatusBadge status={status} /></div>
        </div>

        <div className="relative px-6 pb-7 sm:px-8">
          <div className="-mt-12 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              <Avatar className="h-24 w-24 shrink-0 rounded-3xl border-4 border-card bg-card shadow-lg sm:h-28 sm:w-28">
                <AvatarImage src={business.logo} alt={business.name} className="object-cover" />
                <AvatarFallback className="rounded-3xl text-3xl font-extrabold">{business.name[0]}</AvatarFallback>
              </Avatar>
              <div className="pt-1 sm:pt-16">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{business.name}</h1>
                  {status === "VERIFIED" && <BadgeCheck className="h-6 w-6 text-primary" aria-label="Verified" />}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{business.rating.toFixed(1)}</span>
                  <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />{business.employees} staff</span>
                  <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Registered {shortDate(business.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:pt-16">
              {canVerify && <Button className="h-11 gap-2 rounded-xl px-6 font-semibold" onClick={() => setDialog("verify")}><ShieldCheck className="h-4 w-4" />Verify business</Button>}
              {status === "PENDING" && <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => setDialog("reject")}>Reject</Button>}
              {status === "VERIFIED" && <Button variant="outline" className="h-11 gap-2 rounded-xl border-rose-500/40 px-5 text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
              {status === "SUSPENDED" && <Button className="h-11 rounded-xl px-6 font-semibold" onClick={() => setDialog("reactivate")}>Reactivate</Button>}
            </div>
          </div>

          <RichText html={business.description} className="mt-6 max-w-4xl text-sm leading-relaxed text-muted-foreground sm:text-base" />

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {contacts.map((c) => {
              const inner = (
                <>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><c.icon className="h-5 w-5" /></span>
                  <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.label}</span><span className="block truncate text-sm font-semibold text-foreground">{c.value}</span></span>
                </>
              );
              const cls = "flex items-center gap-3.5 rounded-2xl border border-border/70 bg-muted/20 p-4 transition-colors";
              return c.href
                ? <a key={c.label} href={c.href} className={cn(cls, "hover:border-primary/40 hover:bg-primary/5")}>{inner}</a>
                : <div key={c.label} className={cls}>{inner}</div>;
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Services" value={services.length} icon={Building2} />
        <StatCard label="Orders" value={orders.length} icon={ShoppingBag} tone="violet" />
        <StatCard label="Completed revenue" value={money(revenue)} icon={Wallet} tone="emerald" />
        <StatCard label="Rating" value={business.rating.toFixed(1)} icon={Star} tone="amber" hint={`${business.employees} staff`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Business information" description="Registration and profile details">
            <DetailList items={[
              { label: "Business ID", value: business.id }, { label: "Category", value: business.category }, { label: "Registered", value: shortDate(business.createdAt) },
              { label: "Verified on", value: business.verifiedAt ? shortDate(business.verifiedAt) : "Not verified" }, { label: "Employees", value: business.employees }, { label: "City", value: business.city },
            ]} />
          </Panel>

          <Panel title="Services" description={`${services.length} listed by this business`}>
            {services.length === 0 ? <EmptyState icon={Building2} title="No services yet" description="This business has not listed any services." /> : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {services.map((sv) => (
                  <li key={sv.id}>
                    <Link href={`/services/${sv.id}`} className="group flex h-full gap-4 rounded-2xl border border-border/70 bg-background p-3 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={sv.image} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold group-hover:text-primary">{sv.title}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{money(sv.price)} · {sv.orders} orders</p>
                        <div className="mt-2"><StatusBadge status={sv.status} /></div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Verification documents" description="Submitted by the business owner">
            <ul className="grid gap-3 md:grid-cols-2">
              {business.documents.map((d) => (
                <li key={d.name} className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-background p-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileText className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{d.type}</p><p className="truncate text-xs text-muted-foreground">{d.name} · {d.size}</p><p className="text-xs text-muted-foreground">Uploaded {shortDate(d.uploadedAt)}</p></div>
                  <div className="flex gap-1.5">
                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" aria-label="View" onClick={() => toast.info(`Opening ${d.name}…`)}><Eye className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" aria-label="Download" onClick={() => toast.success(`Downloading ${d.name}`)}><Download className="h-4 w-4" /></Button>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Admin review notes" description="Internal only — visible to admin staff">
            <RichTextEditor value={notesValue} onChange={setNotes} placeholder="Write your review notes, follow-ups or concerns about this business…" minHeight={160} />
            <div className="mt-4 flex items-center justify-end gap-3">
              {notes !== null && notes !== savedNotes && <Button variant="ghost" className="h-11 rounded-xl" onClick={() => setNotes(null)}>Discard</Button>}
              <Button className="h-11 rounded-xl px-6" disabled={notes === null || notes === savedNotes} onClick={() => { if (notes === null) return; setSavedNotes(isRichTextEmpty(notes) ? "" : notes); setNotes(null); toast.success("Review notes saved"); }}>Save notes</Button>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Owner">
            {owner ? (<div className="space-y-4">
              <PersonCell name={owner.name} sub={owner.email} avatar={owner.avatar} />
              <div className="rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground"><p>{owner.phone}</p><p className="mt-0.5"><span className="font-semibold text-foreground">{owner.jobs}</span> jobs completed</p></div>
              <Button asChild variant="outline" className="h-11 w-full rounded-xl"><Link href={`/providers/${owner.id}`}><Users className="h-4 w-4" />View provider profile</Link></Button>
            </div>) : <p className="text-sm text-muted-foreground">Owner not found</p>}
          </Panel>

          <Panel title="Order summary" description={`${orders.length} orders in total`}>
            <ul className="space-y-4">
              {byStatus.map((x) => (
                <li key={x.s} className="text-sm">
                  <div className="mb-1.5 flex justify-between"><span className="font-medium capitalize">{x.s.toLowerCase().replace("_", " ")}</span><span className="font-semibold">{x.n}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(x.n / maxN) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Verification history" description="Every status change, newest last">
            <ol className="relative space-y-5 border-l-2 border-border pl-6">
              {history.map((e) => (
                <li key={e.id} className="relative">
                  <span className={cn("absolute -left-[31px] top-1 h-3 w-3 rounded-full ring-4 ring-card", TONE[e.tone])} />
                  <p className="text-sm font-bold">{e.title}</p>
                  <p className="text-xs text-muted-foreground">{shortDate(e.date)} · {e.by}</p>
                  {e.note && <RichText html={e.note} className="mt-2 rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm text-muted-foreground" />}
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

export default function BusinessDetail({ id }: { id: string }) {
  return USE_BACKEND_BUSINESSES ? <BusinessDetailLive id={id} /> : <BusinessDetailDummy id={id} />;
}
