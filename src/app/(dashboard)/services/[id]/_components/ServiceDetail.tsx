"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, Building2, CheckCircle2, ChevronLeft, ChevronRight, Clock, EyeOff, FileText, History, NotebookPen, Package, RotateCcw, ShoppingBag, Sparkles, Star, TrendingUp, UserRound, Wallet, BadgeDollarSign, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { RichConfirmDialog, SectionTitle } from "../../../_market/parts";
import { BarCompare } from "@/components/admin/charts";
import { cn } from "@/lib/utils";
import { USE_BACKEND_SERVICES } from "@/lib/backend";
import ServiceDetailLive from "./ServiceDetailLive";
import { CUSTOMERS, MONTHS, ORDERS, TODAY, daysAgo, getBusiness, getProvider, getService, type ServiceStatus } from "@/data/adminData";

type Action = "approve" | "suspend" | "unpublish" | "reinstate";
interface Ev { id: string; title: string; date: string; by: string; note?: string; tone: "emerald" | "rose" | "blue" | "amber" }
const TONE = { blue: "bg-primary", emerald: "bg-emerald-500", rose: "bg-rose-500", amber: "bg-amber-500" } as const;
const GALLERY = ["photo-1621905251189-08b45d6a269e", "photo-1581578731548-c64695cc6952", "photo-1585704032915-c3400ca199e7", "photo-1621905251189-08b45d6a269e"];
const REVIEW_TEXT = ["Arrived on time and did a very clean job.", "Good value for the price. Will book again.", "Professional and polite, explained everything.", "Took a bit longer than expected but the result is great."];

function ServiceDetailDummy({ id }: { id: string }) {
  const service = getService(id);
  const [status, setStatus] = useState<ServiceStatus | null>(service?.status ?? null);
  const [featured, setFeatured] = useState(false);
  const [dialog, setDialog] = useState<Action | null>(null);
  const [gallery, setGallery] = useState(0);
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState<{ id: string; html: string; date: string }[]>([]);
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

  const big = (src: string) => src.replace(/w=\d+/, "w=1400");
  const slides = [big(service.image), ...GALLERY.slice(1).map((g) => `https://images.unsplash.com/${g}?q=80&w=1400&auto=format&fit=crop`)];
  const thumbs = [service.image.replace(/w=\d+/, "w=300"), ...GALLERY.slice(1).map((g) => `https://images.unsplash.com/${g}?q=80&w=300&auto=format&fit=crop`)];
  const go = (d: number) => setGallery((g) => (g + d + slides.length) % slides.length);
  const canApprove = status === "PENDING_APPROVAL";

  return (
    <AdminPage>
      <Link href="/services" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" />Back to services
      </Link>

      {/* Hero: gallery (main image, thumbnails below) + service summary */}
      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          {/* Gallery */}
          <div className="min-w-0 space-y-4">
            <div className="group relative aspect-[16/10] overflow-hidden rounded-3xl bg-muted shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={gallery} src={slides[gallery]} alt={service.title} className="h-full w-full object-cover animate-in fade-in duration-300" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-background/95 px-1.5 py-1 shadow-sm backdrop-blur"><StatusBadge status={status} /></span>
                {featured && <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-sm"><Sparkles className="h-3.5 w-3.5" />Featured</span>}
              </div>
              <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{gallery + 1} / {slides.length}</span>
              <button type="button" onClick={() => go(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-md backdrop-blur transition-opacity hover:bg-background group-hover:opacity-100"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" onClick={() => go(1)} aria-label="Next image" className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-md backdrop-blur transition-opacity hover:bg-background group-hover:opacity-100"><ChevronRight className="h-5 w-5" /></button>
            </div>

            {/* Thumbnails BELOW the main image */}
            <div className="grid grid-cols-4 gap-3">
              {thumbs.map((t, i) => (
                <button key={i} type="button" onClick={() => setGallery(i)} aria-label={`Show image ${i + 1}`} aria-current={gallery === i}
                  className={cn("relative aspect-[4/3] overflow-hidden rounded-2xl border-2 transition-all", gallery === i ? "border-primary shadow-md ring-2 ring-primary/20" : "border-transparent opacity-70 hover:opacity-100")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="flex min-w-0 flex-col gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold">{service.category}</span>
                <span className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold text-muted-foreground">{service.subcategory}</span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{service.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{service.rating.toFixed(1)} <span className="font-normal text-muted-foreground">({service.reviews} reviews)</span></span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground"><ShoppingBag className="h-4 w-4" />{service.orders} orders</span>
              </div>
            </div>

            <div className="rounded-2xl bg-primary/5 p-5 ring-1 ring-primary/15">
              <p className="text-sm text-muted-foreground">Price per booking</p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight text-primary">{money(service.price)}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Duration</p><p className="mt-1 flex items-center gap-1.5 text-base font-bold"><Clock className="h-4 w-4 text-primary" />{service.duration}</p></div>
              <div className="rounded-2xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Listed</p><p className="mt-1 text-base font-bold">{shortDate(service.createdAt)}</p></div>
              <div className="col-span-2 rounded-2xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Service ID</p><p className="mt-1 truncate text-base font-bold">{service.id}</p></div>
            </div>

            {provider && (
              <div className="rounded-2xl border border-border/70 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Offered by</p>
                <PersonCell name={business?.name ?? provider.name} sub={provider.name} avatar={provider.avatar} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {business && <Button asChild variant="outline" size="sm" className="h-9 gap-2 rounded-xl"><Link href={`/businesses/${business.id}`}><Building2 className="h-4 w-4" />Business</Link></Button>}
                  <Button asChild variant="outline" size="sm" className="h-9 gap-2 rounded-xl"><Link href={`/providers/${provider.id}`}><UserRound className="h-4 w-4" />Provider</Link></Button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-5">
              {canApprove && <Button className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => setDialog("approve")}><CheckCircle2 className="h-4 w-4" />Approve</Button>}
              {status === "SUSPENDED" && <Button className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => setDialog("reinstate")}><RotateCcw className="h-4 w-4" />Reinstate</Button>}
              {status === "PUBLISHED" && <>
                <Button variant={featured ? "default" : "outline"} className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => { setFeatured((f) => !f); toast.success(featured ? "Removed from featured" : "Service featured on the homepage"); }}><Sparkles className="h-4 w-4" />{featured ? "Featured" : "Feature"}</Button>
                <Button variant="outline" className="h-11 gap-2 rounded-xl px-5 font-semibold" onClick={() => setDialog("unpublish")}><EyeOff className="h-4 w-4" />Unpublish</Button>
              </>}
              {(status === "PUBLISHED" || status === "PENDING_APPROVAL") && <Button variant="outline" className="h-11 gap-2 rounded-xl border-rose-500/40 px-5 font-semibold text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total orders" value={service.orders} icon={ShoppingBag} tone="violet" />
        <StatCard label="Revenue" value={money(service.orders * service.price)} icon={Wallet} tone="emerald" />
        <StatCard label="Recent orders" value={orders.length} icon={TrendingUp} />
        <StatCard label="Avg. order value" value={money(service.price)} icon={BadgeDollarSign} tone="amber" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={FileText} title="Description" description="What the provider promises customers" /></div>
            <div className="p-6">
              <RichText html={service.description} className="text-base leading-relaxed text-muted-foreground" />
              {service.flagReason && status === "SUSPENDED" && <p className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm text-rose-700 dark:text-rose-400"><span className="font-bold">Flagged: </span>{service.flagReason}</p>}
            </div>
          </section>

          <Panel title="Performance" description="Orders per month (estimated)"><BarCompare data={trend} series={[{ key: "orders", label: "Orders" }]} height={260} /></Panel>

          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={MessageSquareQuote} title="Recent reviews" description={`${service.reviews} total · ${service.rating.toFixed(1)} average`} /></div>
            <ul className="divide-y divide-border/60 px-6">
              {reviews.map((r, i) => (
                <li key={i} className="py-5">
                  <div className="flex items-center justify-between gap-3"><PersonCell name={r.c.name} sub={shortDate(r.date)} avatar={r.c.avatar} />
                    <span className="inline-flex gap-0.5">{Array.from({ length: 5 }, (_, k) => <Star key={k} className={cn("h-4 w-4", k < r.stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} />)}</span></div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{r.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <Panel title="Pricing & details"><DetailList items={[
            { label: "Price", value: money(service.price) }, { label: "Duration", value: service.duration }, { label: "Listed", value: shortDate(service.createdAt) },
            { label: "Recent orders", value: orders.length }, { label: "Category", value: service.category }, { label: "Subcategory", value: service.subcategory },
          ]} /></Panel>

          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={NotebookPen} title="Admin notes" description="Visible to admins only" /></div>
            <div className="space-y-4 p-6">
              <RichTextEditor value={note} onChange={setNote} placeholder="Add an internal note about this service…" minHeight={120} />
              <Button className="h-11 gap-2 rounded-xl px-5 font-semibold" disabled={isRichTextEmpty(note)} onClick={() => { setNotes((n) => [{ id: `n-${Date.now()}`, html: note, date: TODAY }, ...n]); setNote(""); toast.success("Note saved"); }}><NotebookPen className="h-4 w-4" />Add note</Button>
              {notes.length > 0 && <ul className="space-y-3">{notes.map((n) => <li key={n.id} className="rounded-2xl bg-muted/50 px-4 py-3 text-sm"><RichText html={n.html} /><span className="mt-1.5 block text-xs text-muted-foreground">You · {shortDate(n.date)}</span></li>)}</ul>}
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4"><SectionTitle icon={History} title="Moderation history" /></div>
            <ol className="relative m-6 space-y-5 border-l border-border pl-6">
              {events.map((e) => (
                <li key={e.id} className="relative"><span className={cn("absolute -left-[31px] top-1.5 h-3 w-3 rounded-full ring-4 ring-card", TONE[e.tone])} />
                  <p className="text-sm font-semibold">{e.title}</p><p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{shortDate(e.date)} · {e.by}</p>
                  {e.note && <div className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-sm text-muted-foreground"><RichText html={e.note} /></div>}</li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {dialog && <RichConfirmDialog open onOpenChange={(o) => !o && setDialog(null)} title={dlg[dialog].title} description={dlg[dialog].description} confirmLabel={dlg[dialog].label}
        destructive={dlg[dialog].destructive} withReason={dlg[dialog].reason} onConfirm={(r) => run(dialog, r)} />}
    </AdminPage>
  );
}

export default function ServiceDetail({ id }: { id: string }) {
  return USE_BACKEND_SERVICES ? <ServiceDetailLive id={id} /> : <ServiceDetailDummy id={id} />;
}
