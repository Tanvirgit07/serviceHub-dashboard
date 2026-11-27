"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Clock, Flag, ImageOff, MessageSquareWarning, ShieldAlert, XCircle, Copy, DollarSign, Keyboard, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminPage, EmptyState, PageHeader, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import RichText from "@/components/admin/RichText";
import { FilterPills, RichConfirmDialog } from "../../_market/parts";
import { cn } from "@/lib/utils";
import { USE_BACKEND_SERVICES } from "@/lib/backend";
import ModerationLive from "./ModerationLive";
import { SERVICES, getBusiness, type Service } from "@/data/adminData";

interface Flag { key: string; label: string; icon: React.ElementType }

const words = (t: string) => new Set(t.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2));

/** Deterministic automated checks for a service. */
function autoChecks(s: Service): Flag[] {
  const out: Flag[] = [];
  const peers = SERVICES.filter((x) => x.category === s.category && x.id !== s.id && x.status === "PUBLISHED");
  if (peers.length) {
    const avg = peers.reduce((a, b) => a + b.price, 0) / peers.length;
    if (s.price > avg * 2 || s.price < avg * 0.4) out.push({ key: "price", label: `Price outlier (${money(s.price)} vs avg ${money(avg)})`, icon: DollarSign });
  }
  const sw = words(s.title);
  const dup = SERVICES.find((x) => {
    if (x.id === s.id) return false;
    const xw = words(x.title);
    const inter = [...sw].filter((w) => xw.has(w)).length;
    return inter / Math.max(1, new Set([...sw, ...xw]).size) >= 0.45;
  });
  if (dup) out.push({ key: "dup", label: `Similar to “${dup.title}”`, icon: Copy });
  const n = parseInt(s.id.replace(/\D/g, ""), 10);
  if (n % 5 === 2 || s.status === "DRAFT") out.push({ key: "img", label: "Only 1 image uploaded", icon: ImageOff });
  if (s.description.length < 90) out.push({ key: "desc", label: "Short description", icon: MessageSquareWarning });
  return out;
}

type Kind = "reject" | "changes";
type Tab = "pending" | "reported";

function ModerationDummy() {
  const [pending, setPending] = useState<Service[]>(() => SERVICES.filter((s) => s.status === "PENDING_APPROVAL"));
  const [reported, setReported] = useState<Service[]>(() => SERVICES.filter((s) => s.status === "SUSPENDED"));
  const [decided, setDecided] = useState<{ s: Service; result: string }[]>([]);
  const [tab, setTab] = useState<Tab>("pending");
  const [active, setActive] = useState(0);
  const [dialog, setDialog] = useState<{ id: string; kind: Kind } | null>(null);

  const list = tab === "pending" ? pending : reported;
  const safeActive = Math.min(active, Math.max(0, list.length - 1));
  const flags = useMemo(() => Object.fromEntries(SERVICES.map((s) => [s.id, autoChecks(s)])), []);

  const approve = useCallback((s: Service) => {
    setPending((p) => p.filter((x) => x.id !== s.id)); setDecided((d) => [{ s, result: "Approved" }, ...d]); toast.success(`“${s.title}” approved`);
  }, []);
  const reinstate = (s: Service) => { setReported((p) => p.filter((x) => x.id !== s.id)); setDecided((d) => [{ s, result: "Reinstated" }, ...d]); toast.success("Service reinstated"); };
  const keepSuspended = (s: Service) => { setReported((p) => p.filter((x) => x.id !== s.id)); toast.info("Report dismissed — service stays suspended"); };

  const confirm = (reason: string) => {
    if (!dialog) return;
    const s = pending.find((x) => x.id === dialog.id);
    if (!s) return;
    setPending((p) => p.filter((x) => x.id !== s.id));
    setDecided((d) => [{ s, result: dialog.kind === "reject" ? "Rejected" : "Changes requested" }, ...d]);
    toast.success(dialog.kind === "reject" ? "Service rejected" : "Change request sent");
    void reason;
  };

  // keyboard shortcuts: ↑/↓ or J/K navigate, A approve, R reject, C request changes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (dialog || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (k === "arrowdown" || k === "j") { e.preventDefault(); setActive((a) => Math.min(list.length - 1, a + 1)); }
      else if (k === "arrowup" || k === "k") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
      else if (tab === "pending" && list[safeActive]) {
        const s = list[safeActive];
        if (k === "a") approve(s); else if (k === "r") setDialog({ id: s.id, kind: "reject" }); else if (k === "c") setDialog({ id: s.id, kind: "changes" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, list, safeActive, tab, approve]);

  const flagged = pending.filter((s) => (flags[s.id] ?? []).length > 0).length;

  return (
    <AdminPage>
      <PageHeader title="Service moderation" description="Approve new listings and handle reported services." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Pending approval" value={pending.length} icon={Clock} tone="amber" hint="awaiting review" />
        <StatCard label="Auto-flagged" value={flagged} icon={AlertTriangle} tone="rose" hint="need a closer look" />
        <StatCard label="Reported services" value={reported.length} icon={Flag} tone="violet" />
        <StatCard label="Decided today" value={decided.length} icon={History} tone="emerald" />
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <FilterPills<Tab> value={tab} onChange={(v) => { setTab(v); setActive(0); }} items={[{ value: "pending", label: "Pending approval", count: pending.length }, { value: "reported", label: "Reported services", count: reported.length }]} />
        {tab === "pending" && <p className="hidden items-center gap-2 text-sm text-muted-foreground md:flex"><Keyboard className="h-4 w-4" /><kbd className="rounded-md border px-1.5 py-0.5 text-xs">↑↓</kbd> navigate <kbd className="rounded-md border px-1.5 py-0.5 text-xs">A</kbd> approve <kbd className="rounded-md border px-1.5 py-0.5 text-xs">R</kbd> reject <kbd className="rounded-md border px-1.5 py-0.5 text-xs">C</kbd> changes</p>}
      </div>

      {list.length === 0 ? (
        <EmptyState icon={CheckCircle2} title={tab === "pending" ? "Queue is clear" : "No reported services"} description="Nothing needs your attention right now." />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          {/* Queue */}
          <aside className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs xl:sticky xl:top-24">
            <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-4">
              <h3 className="text-base font-bold">{tab === "pending" ? "Review queue" : "Reported"}</h3>
              <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border">{list.length} item{list.length > 1 ? "s" : ""}</span>
            </div>
            <ul className="max-h-[560px] divide-y divide-border/50 overflow-y-auto">
              {list.map((x, i) => {
                const f = flags[x.id] ?? [];
                const on = i === safeActive;
                return (
                  <li key={x.id}>
                    <button type="button" onClick={() => setActive(i)} className={cn("flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors", on ? "bg-primary/5" : "hover:bg-muted/40")}>
                      <span className={cn("h-12 w-1 shrink-0 rounded-full", on ? "bg-primary" : "bg-transparent")} />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={x.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm", on ? "font-bold" : "font-semibold")}>{x.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{getBusiness(x.businessId)?.name}</span>
                        <span className="mt-1 flex items-center gap-2 text-xs"><span className="font-bold">{money(x.price)}</span>
                          {tab === "pending" && (f.length ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-600"><AlertTriangle className="h-3 w-3" />{f.length} flag{f.length > 1 ? "s" : ""}</span> : <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-600"><CheckCircle2 className="h-3 w-3" />Clean</span>)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Review panel */}
          {(() => {
            const s = list[safeActive];
            if (!s) return null;
            const fl = flags[s.id] ?? [];
            const biz = getBusiness(s.businessId);
            const failed = new Set(fl.map((f) => f.key));
            const checks = [
              { key: "price", ok: "Price is within the normal range for this category", icon: DollarSign },
              { key: "dup", ok: "No duplicate listing found", icon: Copy },
              { key: "img", ok: "Multiple photos uploaded", icon: ImageOff },
              { key: "desc", ok: "Description is detailed enough", icon: MessageSquareWarning },
            ];
            const passed = checks.filter((c) => !failed.has(c.key)).length;
            return (
              <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
                <div className="relative aspect-[16/7] overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image.replace(/w=\d+/, "w=1400")} alt={s.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute left-5 top-5 flex gap-2"><span className="rounded-full bg-background/95 px-1.5 py-1 backdrop-blur"><StatusBadge status={s.status} /></span><span className="rounded-full bg-background/95 px-3 py-1.5 text-xs font-bold backdrop-blur">{s.category}</span></div>
                  <div className="absolute inset-x-6 bottom-5 flex flex-wrap items-end justify-between gap-3 text-white">
                    <div className="min-w-0"><h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{s.title}</h2><p className="mt-1 text-sm text-white/80">{biz?.name} · {s.subcategory}</p></div>
                    <p className="text-3xl font-extrabold">{money(s.price)}</p>
                  </div>
                </div>

                <div className="space-y-6 p-6 sm:p-8">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[["Duration", s.duration], ["Submitted", shortDate(s.createdAt)], ["Business", biz?.name ?? "—"], ["Service ID", s.id]].map(([k, v]) => (
                      <div key={k} className="min-w-0 rounded-2xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 truncate text-sm font-bold">{v}</p></div>
                    ))}
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">Description</h3>
                    <RichText html={s.description} className="text-base leading-relaxed text-muted-foreground" />
                  </div>

                  {tab === "reported" && s.flagReason && (
                    <p className="flex items-start gap-2.5 rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-700 dark:text-rose-400"><Flag className="mt-0.5 h-4 w-4 shrink-0" /><span><span className="font-bold">Reported: </span>{s.flagReason}</span></p>
                  )}

                  {tab === "pending" && (
                    <div className="rounded-2xl border border-border/70">
                      <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-3.5">
                        <h3 className="text-sm font-bold">Automatic checks</h3>
                        <span className={cn("rounded-full px-3 py-1 text-xs font-bold", passed === checks.length ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600")}>{passed} / {checks.length} passed</span>
                      </div>
                      <ul className="divide-y divide-border/50">
                        {checks.map((c) => {
                          const bad = fl.find((f) => f.key === c.key);
                          return (
                            <li key={c.key} className="flex items-center gap-3.5 px-5 py-3.5">
                              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", bad ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600")}>{bad ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}</span>
                              <span className={cn("text-sm", bad ? "font-semibold" : "text-muted-foreground")}>{bad ? bad.label : c.ok}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-6">
                    {tab === "pending" ? (<>
                      <Button className="h-12 gap-2 rounded-xl px-6 font-semibold" onClick={() => approve(s)}><CheckCircle2 className="h-4 w-4" />Approve</Button>
                      <Button variant="outline" className="h-12 gap-2 rounded-xl px-6 font-semibold" onClick={() => setDialog({ id: s.id, kind: "changes" })}><AlertTriangle className="h-4 w-4" />Request changes</Button>
                      <Button variant="outline" className="h-12 gap-2 rounded-xl border-rose-500/40 px-6 font-semibold text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setDialog({ id: s.id, kind: "reject" })}><XCircle className="h-4 w-4" />Reject</Button>
                    </>) : (<>
                      <Button className="h-12 gap-2 rounded-xl px-6 font-semibold" onClick={() => reinstate(s)}><CheckCircle2 className="h-4 w-4" />Reinstate</Button>
                      <Button variant="outline" className="h-12 gap-2 rounded-xl px-6 font-semibold" onClick={() => keepSuspended(s)}><ShieldAlert className="h-4 w-4" />Keep suspended</Button>
                    </>)}
                    <Button asChild variant="ghost" className="ml-auto h-12 rounded-xl"><Link href={`/services/${s.id}`}>Full details</Link></Button>
                  </div>
                </div>
              </section>
            );
          })()}
        </div>
      )}

      {decided.length > 0 && (
        <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
          <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-4"><History className="h-5 w-5 text-primary" /><h3 className="text-base font-bold">Decided this session</h3></div>
          <ul className="divide-y divide-border/60 px-6">
            {decided.map((d) => (
              <li key={d.s.id + d.result} className="flex items-center justify-between gap-3 py-3.5 text-sm"><span className="truncate font-medium">{d.s.title}</span>
                <Badge variant={d.result === "Approved" || d.result === "Reinstated" ? "success" : d.result === "Rejected" ? "danger" : "warning"} className="px-3 py-1 text-xs">{d.result}</Badge></li>
            ))}
          </ul>
        </section>
      )}

      {dialog && (
        <RichConfirmDialog open onOpenChange={(o) => !o && setDialog(null)} withReason destructive={dialog.kind === "reject"}
          title={dialog.kind === "reject" ? "Reject this service?" : "Request changes"}
          description={dialog.kind === "reject" ? "The provider is notified and the listing is not published." : "The provider can edit and resubmit the listing."}
          reasonLabel={dialog.kind === "reject" ? "Reason for rejection" : "What should be changed?"} confirmLabel={dialog.kind === "reject" ? "Reject" : "Send request"} onConfirm={confirm} />
      )}
    </AdminPage>
  );
}

export default function ModerationQueue() {
  return USE_BACKEND_SERVICES ? <ModerationLive /> : <ModerationDummy />;
}
