"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, Building2, CheckCircle2, Clock, EyeOff, Package, RotateCcw, ShoppingBag, Sparkles, Star, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { BarCompare } from "@/components/admin/charts";
import { cn } from "@/lib/utils";
import { CUSTOMERS, MONTHS, ORDERS, TODAY, daysAgo, getBusiness, getProvider, getService, type ServiceStatus } from "@/data/adminData";

type Action = "approve" | "suspend" | "unpublish" | "reinstate";
interface Ev { id: string; title: string; date: string; by: string; note?: string; tone: "emerald" | "rose" | "blue" | "amber" }
const TONE = { blue: "bg-primary", emerald: "bg-emerald-500", rose: "bg-rose-500", amber: "bg-amber-500" } as const;
const GALLERY = ["photo-1621905251189-08b45d6a269e", "photo-1581578731548-c64695cc6952", "photo-1585704032915-c3400ca199e7", "photo-1621905251189-08b45d6a269e"];
const REVIEW_TEXT = ["Arrived on time and did a very clean job.", "Good value for the price. Will book again.", "Professional and polite, explained everything.", "Took a bit longer than expected but the result is great."];

export default function ServiceDetail({ id }: { id: string }) {
  const service = getService(id);
  const [status, setStatus] = useState<ServiceStatus | null>(service?.status ?? null);
  const [featured, setFeatured] = useState(false);
  const [dialog, setDialog] = useState<Action | null>(null);
  const [gallery, setGallery] = useState(0);
  const [events, setEvents] = useState<Ev[]>(() => {
    if (!service) return [];
    const ev: Ev[] = [{ id: "e1", title: "Service submitted", date: service.createdAt, by: getBusiness(service.businessId)?.name ?? "Provider", tone: "blue" }];
    if (service.status === "PUBLISHED") ev.push({ id: "e2", title: "Approved & published", date: daysAgo(Math.max(0, 5)), by: "Nusrat Jahan", tone: "emerald" });
    if (service.status === "SUSPENDED") ev.push({ id: "e3", title: "Suspended", date: daysAgo(4), by: "Tanvir Ahmed", note: service.flagReason, tone: "rose" });
    return ev;
  });

  const orders = useMemo(() => ORDERS.filter((o) => o.serviceId === id), [id]);
  const trend = useMemo(() => {
    if (!service) return [];
    const total = Math.max(service.orders, 6);
    return MONTHS.map((label, i) => ({ label, orders: Math.round((total / 21) * (i + 1) + ((service.price + i * 7) % 5)) }));
  }, [service]);

  if (!service || !status) {
    return <AdminPage><PageHeader title="Service not found" back={{ href: "/services", label: "Back to services" }} /><EmptyState icon={Package} title="This service does not exist" /></AdminPage>;
  }

  const business = getBusiness(service.businessId);
  const provider = getProvider(service.providerId);
  const reviews = Array.from({ length: 3 }, (_, i) => ({ c: CUSTOMERS[(service.price + i * 3) % CUSTOMERS.length], text: REVIEW_TEXT[(service.orders + i) % REVIEW_TEXT.length], stars: i === 2 ? 4 : 5, date: daysAgo(3 + i * 6) }));

  const run = (a: Action, reason: string) => {
    const m: Record<Action, { st: ServiceStatus; title: string; tone: Ev["tone"]; msg: string }> = {
      approve: { st: "PUBLISHED", title: "Approved & published", tone: "emerald", msg: "Service approved and published" },
      suspend: { st: "SUSPENDED", title: "Suspended", tone: "rose", msg: "Service suspended" },
      unpublish: { st: "DRAFT", title: "Unpublished (moved to draft)", tone: "amber", msg: "Service unpublished" },
      reinstate: { st: "PUBLISHED", title: "Reinstated", tone: "emerald", msg: "Service reinstated" },
    };
    const x = m[a];
    setStatus(x.st);
    setEvents((e) => [...e, { id: `e-${Date.now()}`, title: x.title, date: TODAY, by: "You (Admin)", note: reason || undefined, tone: x.tone }]);
    toast.success(x.msg);
  };

  const dlg: Record<Action, { title: string; description: string; label: string; destructive?: boolean; reason?: boolean }> = {
    approve: { title: "Approve this service?", description: "It becomes visible to customers immediately.", label: "Approve" },
    suspend: { title: "Suspend this service?", description: "Hidden from customers; the provider is notified with your reason.", label: "Suspend", destructive: true, reason: true },
    unpublish: { title: "Unpublish this service?", description: "It returns to draft until the provider republishes it.", label: "Unpublish", reason: true },
    reinstate: { title: "Reinstate this service?", description: "It will be visible to customers again.", label: "Reinstate" },
  };

  return (
    <AdminPage>
      <PageHeader title={service.title} back={{ href: "/services", label: "Back to services" }} description={`${service.category} · ${service.subcategory}`}
        actions={<>
          {status === "PENDING_APPROVAL" && <Button onClick={() => setDialog("approve")}><CheckCircle2 className="h-4 w-4" />Approve</Button>}
          {status === "SUSPENDED" && <Button onClick={() => setDialog("reinstate")}><RotateCcw className="h-4 w-4" />Reinstate</Button>}
          {status === "PUBLISHED" && <>
            <Button variant={featured ? "default" : "outline"} onClick={() => { setFeatured((f) => !f); toast.success(featured ? "Removed from featured" : "Service featured on the homepage"); }}><Sparkles className="h-4 w-4" />{featured ? "Featured" : "Feature"}</Button>
            <Button variant="outline" onClick={() => setDialog("unpublish")}><EyeOff className="h-4 w-4" />Unpublish</Button>
          </>}
          {(status === "PUBLISHED" || status === "PENDING_APPROVAL") && <Button variant="destructive" onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
        </>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery === 0 ? service.image : `https://images.unsplash.com/${GALLERY[gallery]}?q=80&w=900&auto=format&fit=crop`} alt={service.title} className="h-64 w-full object-cover sm:h-80" />
            <div className="flex gap-2 p-3">
              {GALLERY.map((g, i) => (
                <button key={g} onClick={() => setGallery(i)} aria-label={`Image ${i + 1}`} className={cn("overflow-hidden rounded-lg border-2", gallery === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i === 0 ? service.image : `https://images.unsplash.com/${g}?q=80&w=200&auto=format&fit=crop`} alt="" className="h-14 w-20 object-cover" />
                </button>
              ))}
            </div>
          </section>

          <Panel title="Description"><p className="text-sm leading-relaxed text-muted-foreground">{service.description}</p>
            {service.flagReason && status === "SUSPENDED" && <p className="mt-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-xs text-rose-700 dark:text-rose-400"><span className="font-semibold">Flagged: </span>{service.flagReason}</p>}
          </Panel>

          <Panel title="Performance" description="Orders per month (estimated)"><BarCompare data={trend} series={[{ key: "orders", label: "Orders" }]} height={220} /></Panel>

          <Panel title="Recent reviews" description={`${service.reviews} total · ${service.rating.toFixed(1)} average`}>
            <ul className="divide-y divide-border/60">
              {reviews.map((r, i) => (
                <li key={i} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3"><PersonCell name={r.c.name} sub={shortDate(r.date)} avatar={r.c.avatar} />
                    <span className="inline-flex gap-0.5">{Array.from({ length: 5 }, (_, k) => <Star key={k} className={cn("h-3.5 w-3.5", k < r.stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} />)}</span></div>
                  <p className="mt-2 text-sm text-muted-foreground">{r.text}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Status"><div className="flex items-center justify-between"><StatusBadge status={status} />{featured && <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" />Featured</span>}</div></Panel>
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Orders" value={service.orders} icon={ShoppingBag} tone="violet" />
            <StatCard label="Revenue" value={money(service.orders * service.price)} icon={Wallet} tone="emerald" />
          </div>
          <Panel title="Pricing & details"><DetailList items={[
            { label: "Price", value: money(service.price) }, { label: "Duration", value: service.duration }, { label: "Listed", value: shortDate(service.createdAt) },
            { label: "Recent orders", value: orders.length }, { label: "Service ID", value: service.id }, { label: "Rating", value: `${service.rating.toFixed(1)} (${service.reviews})` },
          ]} /></Panel>
          <Panel title="Provider">
            <div className="space-y-3">
              {provider && <PersonCell name={provider.name} sub={provider.email} avatar={provider.avatar} />}
              <div className="flex flex-col gap-2">
                {business && <Button asChild variant="outline" size="sm"><Link href={`/businesses/${business.id}`}><Building2 className="h-4 w-4" />{business.name}</Link></Button>}
                {provider && <Button asChild variant="outline" size="sm"><Link href={`/providers/${provider.id}`}>View provider</Link></Button>}
              </div>
            </div>
          </Panel>
          <Panel title="Moderation history">
            <ol className="relative space-y-4 border-l border-border pl-5">
              {events.map((e) => (
                <li key={e.id} className="relative"><span className={cn("absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-card", TONE[e.tone])} />
                  <p className="text-xs font-semibold">{e.title}</p><p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="h-3 w-3" />{shortDate(e.date)} · {e.by}</p>
                  {e.note && <p className="mt-1 rounded-lg bg-muted/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">{e.note}</p>}</li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>

      {dialog && <ConfirmDialog open onOpenChange={(o) => !o && setDialog(null)} title={dlg[dialog].title} description={dlg[dialog].description} confirmLabel={dlg[dialog].label}
        destructive={dlg[dialog].destructive} withReason={dlg[dialog].reason} onConfirm={(r) => run(dialog, r)} />}
    </AdminPage>
  );
}
