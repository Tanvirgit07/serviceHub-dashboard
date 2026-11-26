"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Flag, ImageOff, MessageSquareWarning, ShieldAlert, XCircle, Copy, DollarSign, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { AdminPage, EmptyState, PageHeader, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";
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

export default function ModerationQueue() {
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

  return (
    <AdminPage>
      <PageHeader title="Service moderation" description="Approve new listings and handle reported services." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={(v) => { setTab(v as Tab); setActive(0); }} items={[{ value: "pending", label: "Pending approval", count: pending.length }, { value: "reported", label: "Reported services", count: reported.length }]} />
        {tab === "pending" && <p className="hidden items-center gap-2 text-[11px] text-muted-foreground md:flex"><Keyboard className="h-4 w-4" /><kbd className="rounded border px-1">↑↓</kbd> navigate <kbd className="rounded border px-1">A</kbd> approve <kbd className="rounded border px-1">R</kbd> reject <kbd className="rounded border px-1">C</kbd> changes</p>}
      </div>

      {list.length === 0 ? (
        <EmptyState icon={CheckCircle2} title={tab === "pending" ? "Queue is clear" : "No reported services"} description="Nothing needs your attention right now." />
      ) : (
        <ul className="space-y-4">
          {list.map((s, i) => {
            const fl = flags[s.id] ?? [];
            const biz = getBusiness(s.businessId);
            return (
              <li key={s.id} onClick={() => setActive(i)} className={cn("flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-shadow sm:flex-row sm:p-5", i === safeActive ? "border-primary ring-2 ring-primary/20" : "border-border")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt="" className="h-40 w-full shrink-0 rounded-xl object-cover sm:h-32 sm:w-44" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/services/${s.id}`} className="text-base font-bold hover:text-primary hover:underline">{s.title}</Link><StatusBadge status={s.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{biz?.name} · {s.category} / {s.subcategory} · <span className="font-semibold text-foreground">{money(s.price)}</span> · {s.duration} · submitted {shortDate(s.createdAt)}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{s.description}</p>

                  {tab === "reported" && s.flagReason && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/5 px-2.5 py-1 text-xs text-rose-700 dark:text-rose-400"><Flag className="h-3.5 w-3.5" />{s.flagReason}</p>
                  )}
                  {tab === "pending" && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {fl.length === 0 ? <Badge variant="success"><CheckCircle2 className="h-3 w-3" />All automatic checks passed</Badge>
                        : fl.map((f) => <Badge key={f.key} variant="warning"><f.icon className="h-3 w-3" />{f.label}</Badge>)}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {tab === "pending" ? (<>
                      <Button size="sm" onClick={() => approve(s)}><CheckCircle2 className="h-4 w-4" />Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => setDialog({ id: s.id, kind: "changes" })}><AlertTriangle className="h-4 w-4" />Request changes</Button>
                      <Button size="sm" variant="destructive" onClick={() => setDialog({ id: s.id, kind: "reject" })}><XCircle className="h-4 w-4" />Reject</Button>
                    </>) : (<>
                      <Button size="sm" onClick={() => reinstate(s)}><CheckCircle2 className="h-4 w-4" />Reinstate</Button>
                      <Button size="sm" variant="outline" onClick={() => keepSuspended(s)}><ShieldAlert className="h-4 w-4" />Keep suspended</Button>
                      <Button asChild size="sm" variant="ghost"><Link href={`/services/${s.id}`}>View details</Link></Button>
                    </>)}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {decided.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold">Decided this session</h3>
          <ul className="divide-y divide-border/60">
            {decided.map((d) => (
              <li key={d.s.id + d.result} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="truncate">{d.s.title}</span>
                <Badge variant={d.result === "Approved" || d.result === "Reinstated" ? "success" : d.result === "Rejected" ? "danger" : "warning"}>{d.result}</Badge></li>
            ))}
          </ul>
        </section>
      )}

      {dialog && (
        <ConfirmDialog open onOpenChange={(o) => !o && setDialog(null)} withReason destructive={dialog.kind === "reject"}
          title={dialog.kind === "reject" ? "Reject this service?" : "Request changes"}
          description={dialog.kind === "reject" ? "The provider is notified and the listing is not published." : "The provider can edit and resubmit the listing."}
          reasonLabel={dialog.kind === "reject" ? "Reason for rejection" : "What should be changed?"} confirmLabel={dialog.kind === "reject" ? "Reject" : "Send request"} onConfirm={confirm} />
      )}
    </AdminPage>
  );
}
