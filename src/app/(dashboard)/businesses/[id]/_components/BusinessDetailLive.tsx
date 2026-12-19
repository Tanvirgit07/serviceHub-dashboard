"use client";

import Link from "next/link";
import { useState } from "react";
import { Ban, BadgeCheck, Building2, CalendarDays, ChevronLeft, ExternalLink, FileText, Loader2, MapPin, Phone, RefreshCw, ShieldCheck, ShoppingBag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import RichTextEditor from "@/components/admin/RichTextEditor";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/apiClient";
import type { DecisionAction } from "@/features/businesses/api";
import { DOC_LABEL, TONE_CLASS, formatBytes } from "@/features/businesses/adapter";
import { useBusiness, useBusinessDecision, useSaveBusinessNote } from "@/features/businesses/hooks";
import DecisionDialog from "../../_components/DecisionDialog";

const DLG: Record<DecisionAction, { title: string; description: string; label: string; destructive?: boolean; required?: boolean }> = {
  verify: { title: "Verify this business?", description: "It will be able to publish services and receive orders.", label: "Verify business" },
  reject: { title: "Reject verification?", description: "The provider will be asked to resubmit documents.", label: "Reject", destructive: true, required: true },
  suspend: { title: "Suspend this business?", description: "All its services are hidden and new orders are blocked.", label: "Suspend", destructive: true, required: true },
  reactivate: { title: "Reactivate this business?", description: "Services become visible again.", label: "Reactivate" },
};

/** Business detail backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_BUSINESSES=true). */
export default function BusinessDetailLive({ id }: { id: string }) {
  const q = useBusiness(id);
  const decide = useBusinessDecision();
  const saveNote = useSaveBusinessNote();
  const [dialog, setDialog] = useState<DecisionAction | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const back = { href: "/businesses", label: "Back to businesses" };

  if (q.isLoading) {
    return (
      <AdminPage>
        <div className="h-5 w-32 animate-pulse rounded bg-muted" />
        <div className="overflow-hidden rounded-md border border-border/80 bg-card">
          <div className="h-44 w-full animate-pulse bg-muted sm:h-52" />
          <div className="px-6 pb-6">
            <div className="-mt-6 flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="h-24 w-24 shrink-0 animate-pulse rounded-full border-4 border-card bg-muted" />
              <div className="flex-1 space-y-2 pt-2 sm:pt-7">
                <div className="h-7 w-52 animate-pulse rounded bg-muted" />
                <div className="h-4 w-64 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="h-14 animate-pulse rounded-md bg-muted" />
              <div className="h-14 animate-pulse rounded-md bg-muted" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      </AdminPage>
    );
  }
  if (q.isError || !q.data) {
    if (q.error instanceof ApiError && q.error.status === 404) return <AdminPage><PageHeader title="Business not found" back={back} /><EmptyState icon={Building2} title="This business does not exist" /></AdminPage>;
    return (
      <AdminPage><PageHeader title="Business" back={back} />
        <EmptyState icon={Ban} title="Could not load this business" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const b = q.data;
  const status = b.status;
  const savedNotes = b.adminNote ?? "";
  const notesValue = notes ?? savedNotes;
  const contacts = [
    { icon: MapPin, label: "Address", value: b.address },
    { icon: Phone, label: "Phone", value: b.phone, href: `tel:${b.phone.replace(/[^+\d]/g, "")}` },
  ];
  const dlg = dialog ? DLG[dialog] : null;

  return (
    <AdminPage>
      <Link href="/businesses" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />Back to businesses</Link>

      <section className="overflow-hidden rounded-md border border-border/80 bg-card">
        <div className="relative h-44 sm:h-52">
          {b.coverUrl
            /* eslint-disable-next-line @next/next/no-img-element */
            ? <img src={b.coverUrl} alt={`${b.businessName} cover`} className="h-full w-full object-cover" />
            : <div className="flex h-full w-full items-center justify-center bg-muted/40"><span className="rounded bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">No cover image</span></div>}
          {b.coverUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/5 to-transparent" />}
          <div className="absolute left-5 top-4 flex flex-wrap items-center gap-2">
            {b.category && <span className="rounded bg-background/95 px-2.5 py-1 text-xs font-semibold text-foreground backdrop-blur">{b.category.name}</span>}
            {b.city && <span className="inline-flex items-center gap-1 rounded bg-background/95 px-2.5 py-1 text-xs font-semibold text-foreground backdrop-blur"><MapPin className="h-3.5 w-3.5 text-primary" />{b.city}</span>}
          </div>
          <div className="absolute right-5 top-4 rounded bg-background/95 px-1.5 py-0.5 backdrop-blur"><StatusBadge status={status} /></div>
        </div>

        <div className="relative px-5 pb-6 sm:px-6">
          <div className="-mt-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <Avatar className="h-24 w-24 shrink-0 rounded-full border-4 border-card bg-background">
                {b.logoUrl && <AvatarImage src={b.logoUrl} alt={b.businessName} className="object-cover" />}
                <AvatarFallback className="bg-muted text-2xl font-bold text-foreground">{b.businessName[0]}</AvatarFallback>
              </Avatar>
              <div className="pt-1 sm:pt-7">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{b.businessName}</h1>
                  {status === "VERIFIED" && <BadgeCheck className="h-5 w-5 text-primary" aria-label="Verified" />}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                  <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />{b.staffCount} staff</span>
                  <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Registered {shortDate(b.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:pt-7">
              {status === "PENDING" && <Button className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold" onClick={() => setDialog("verify")}><ShieldCheck className="h-4 w-4" />Verify business</Button>}
              {status === "PENDING" && <Button variant="outline" className="h-9 rounded-md px-4 text-xs font-semibold" onClick={() => setDialog("reject")}>Reject</Button>}
              {(status === "VERIFIED" || status === "PENDING") && <Button variant="outline" className="h-11 gap-2 rounded-md border-rose-500/40 px-5 text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setDialog("suspend")}><Ban className="h-4 w-4" />Suspend</Button>}
              {status === "SUSPENDED" && <Button className="h-11 rounded-md px-6 font-semibold" onClick={() => setDialog("reactivate")}>Reactivate</Button>}
            </div>
          </div>

          {!isRichTextEmpty(b.description ?? "") && <RichText html={b.description} className="mt-6 max-w-4xl text-sm leading-relaxed text-muted-foreground sm:text-base" />}

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {contacts.map((c) => {
              const inner = (
                <>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><c.icon className="h-5 w-5" /></span>
                  <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.label}</span><span className="block truncate text-sm font-semibold text-foreground">{c.value}</span></span>
                </>
              );
              const cls = "flex items-center gap-3.5 rounded-md border border-border/70 bg-muted/20 p-4 transition-colors";
              return c.href ? <a key={c.label} href={c.href} className={cn(cls, "hover:border-primary/40 hover:bg-primary/5")}>{inner}</a> : <div key={c.label} className={cls}>{inner}</div>;
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Services" value={b.servicesCount} icon={Building2} />
        <StatCard label="Orders" value={b.ordersCount} icon={ShoppingBag} tone="violet" />
        <StatCard label="Documents" value={b.documentsCount} icon={FileText} tone="emerald" />
        <StatCard label="Staff" value={b.staffCount} icon={Users} tone="amber" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Business information" description="Registration and profile details">
            <DetailList items={[
              { label: "Business ID", value: b.id }, { label: "Category", value: b.category?.name ?? "—" }, { label: "Registered", value: shortDate(b.createdAt) },
              { label: "Verified on", value: b.verifiedAt ? shortDate(b.verifiedAt) : "Not verified" }, { label: "Employees", value: b.employees ?? "—" }, { label: "City", value: b.city ?? "—" },
              { label: "Experience", value: b.experienceYears === null ? "—" : `${b.experienceYears} years` }, { label: "Accepting orders", value: b.isAcceptingOrders ? "Yes" : "No" },
              { label: "Service areas", value: b.serviceAreas.length ? b.serviceAreas.join(", ") : "—" },
            ]} />
          </Panel>

          <Panel title="Services" description={`${b.services.length} listed by this business`}>
            {b.services.length === 0 ? <EmptyState icon={Building2} title="No services yet" description="This business has not listed any services." /> : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {b.services.map((sv) => (
                  <li key={sv.id} className="rounded-md border border-border/70 bg-background p-4">
                    <p className="truncate text-sm font-bold">{sv.title}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{money(sv.price)}</p>
                    <div className="mt-2"><StatusBadge status={sv.availability} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Verification documents" description="Submitted by the business owner">
            {b.documents.length === 0 ? <EmptyState icon={FileText} title="No documents uploaded" /> : (
              <ul className="grid gap-3 md:grid-cols-2">
                {b.documents.map((d) => (
                  <li key={d.id} className="flex items-center gap-3.5 rounded-md border border-border/70 bg-background p-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><FileText className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{DOC_LABEL[d.type] ?? d.type}</p>
                      <p className="truncate text-xs text-muted-foreground">{d.fileName} · {formatBytes(d.size)}</p>
                      <p className="text-xs text-muted-foreground">Uploaded {shortDate(d.uploadedAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status={d.status} />
                      <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">View<ExternalLink className="h-3 w-3" /></a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Admin review notes" description="Internal only — visible to admin staff">
            <RichTextEditor value={notesValue} onChange={setNotes} placeholder="Write your review notes, follow-ups or concerns about this business…" minHeight={160} />
            <div className="mt-4 flex items-center justify-end gap-3">
              {notes !== null && notes !== savedNotes && <Button variant="ghost" className="h-11 rounded-md" disabled={saveNote.isPending} onClick={() => setNotes(null)}>Discard</Button>}
              <Button className="h-11 gap-2 rounded-md px-6" disabled={notes === null || notes === savedNotes || saveNote.isPending}
                onClick={() => { if (notes === null) return; saveNote.mutate({ id: b.id, note: isRichTextEmpty(notes) ? "" : notes }, { onSuccess: () => setNotes(null) }); }}>
                {saveNote.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Save notes
              </Button>
            </div>
            {b.adminNoteUpdatedAt && <p className="mt-2 text-right text-xs text-muted-foreground">Last saved {shortDate(b.adminNoteUpdatedAt)}</p>}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Owner">
            <div className="space-y-4">
              <PersonCell name={b.owner.name} sub={b.owner.email} avatar={b.owner.avatarUrl ?? undefined} />
              {b.owner.phone && <div className="rounded-md bg-muted/40 p-4 text-sm text-muted-foreground"><p>{b.owner.phone}</p></div>}
              <Button asChild variant="outline" className="h-11 w-full rounded-md"><Link href={`/providers/${b.owner.id}`}><Users className="h-4 w-4" />View provider profile</Link></Button>
            </div>
          </Panel>

          <Panel title="Verification history" description="Every status change, newest first">
            {b.history.length === 0 ? <p className="text-sm text-muted-foreground">No history yet.</p> : (
              <ol className="relative space-y-5 border-l-2 border-border pl-6">
                {b.history.map((e) => (
                  <li key={e.id} className="relative">
                    <span className={cn("absolute -left-[31px] top-1 h-3 w-3 rounded-full ring-4 ring-card", TONE_CLASS[e.tone] ?? "bg-primary")} />
                    <p className="text-sm font-bold">{e.title}</p>
                    <p className="text-xs text-muted-foreground">{shortDate(e.createdAt)} · {e.by}</p>
                    {!isRichTextEmpty(e.note ?? "") && <RichText html={e.note} className="mt-2 rounded-md bg-muted/60 px-3.5 py-2.5 text-sm text-muted-foreground" />}
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </div>

      {dialog && dlg && (
        <DecisionDialog key={dialog} title={dlg.title} description={dlg.description} confirmLabel={dlg.label} destructive={dlg.destructive} noteRequired={dlg.required}
          pending={decide.isPending} onCancel={() => setDialog(null)}
          onConfirm={(note) => decide.mutate({ id: b.id, action: dialog, note }, { onSuccess: () => setDialog(null) })} />
      )}
    </AdminPage>
  );
}
