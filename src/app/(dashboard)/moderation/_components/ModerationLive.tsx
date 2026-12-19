"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Ban, CheckCircle2, Clock, Copy, DollarSign, Flag, History, ImageOff, Keyboard, Loader2, MessageSquareWarning, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminPage, EmptyState, PageHeader, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import RichText from "@/components/admin/RichText";
import { isRichTextEmpty } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/features/customers/hooks";
import { FilterPills } from "../../_market/parts";
import DecisionDialog from "../../businesses/_components/DecisionDialog";
import { servicesApi, type ApiModerationItem, type ApiServiceCheck, type ModerationTab } from "@/features/services/api";
import { CHECK_OK, FLAG_LABEL, durationLabel } from "@/features/services/adapter";
import { useModerationQueue, useRefreshServices, useServiceAction } from "@/features/services/hooks";

type Kind = "reject" | "request-changes";
const CHECK_ICON: Record<ApiServiceCheck["key"], React.ElementType> = { price: DollarSign, duplicate: Copy, images: ImageOff, description: MessageSquareWarning };
const CHECK_KEYS = ["price", "duplicate", "images", "description"] as const;
const bizName = (x: ApiModerationItem) => x.provider.businessName ?? x.provider.name;
const cover = (x: ApiModerationItem) => x.images[0]?.url ?? x.image;

/** Moderation queue backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_SERVICES=true). */
export default function ModerationLive() {
  const [tab, setTab] = useState<ModerationTab>("pending");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const q = useModerationQueue(tab, tab === "pending" && flaggedOnly);
  const allPending = useModerationQueue("pending", false);
  const act = useServiceAction();
  const refresh = useRefreshServices();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ id: string; kind: Kind } | null>(null);
  const [decided, setDecided] = useState<{ id: string; title: string; result: string }[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const list = useMemo(() => q.data?.rows ?? [], [q.data]);
  const counts = q.data?.counts ?? allPending.data?.counts ?? { pending: 0, reported: 0 };
  const flaggedCount = (allPending.data?.rows ?? []).filter((r) => r.flagged).length;
  const active = list.find((x) => x.id === activeId) ?? list[0];

  const decide = (x: ApiModerationItem, action: "approve" | Kind | "reinstate", result: string, reason?: string, done?: () => void) =>
    act.mutate({ id: x.id, action, reason }, { onSuccess: () => { setDecided((d) => [{ id: x.id + result, title: x.title, result }, ...d]); setSelected((s) => s.filter((i) => i !== x.id)); done?.(); } });

  // keyboard shortcuts: ↑/↓ or J/K navigate, A approve, R reject, C request changes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (dialog || act.isPending || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      const i = Math.max(0, list.findIndex((x) => x.id === active?.id));
      if (k === "arrowdown" || k === "j") { e.preventDefault(); setActiveId(list[Math.min(list.length - 1, i + 1)]?.id ?? null); }
      else if (k === "arrowup" || k === "k") { e.preventDefault(); setActiveId(list[Math.max(0, i - 1)]?.id ?? null); }
      else if (tab === "pending" && active) {
        if (k === "a") act.mutate({ id: active.id, action: "approve" }, { onSuccess: () => setDecided((d) => [{ id: active.id + "Approved", title: active.title, result: "Approved" }, ...d]) });
        else if (k === "r") setDialog({ id: active.id, kind: "reject" });
        else if (k === "c") setDialog({ id: active.id, kind: "request-changes" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, list, active, tab, act]);

  const bulkApprove = async () => {
    setBulkBusy(true);
    let ok = 0; let failed = 0; let lastErr: unknown;
    for (const id of selected) {
      try { await servicesApi.act(id, "approve"); ok++; } catch (e) { failed++; lastErr = e; }
    }
    refresh();
    if (ok) toast.success(`${ok} service${ok > 1 ? "s" : ""} approved`);
    if (failed) toast.error(`${failed} failed: ${errorMessage(lastErr)}`);
    setSelected([]); setBulkBusy(false);
  };

  const header = <PageHeader title="Service moderation" description="Approve new listings and handle reported services." />;
  if (q.isLoading && !q.data) {
    return (
      <AdminPage>
        {header}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="h-14 animate-pulse rounded-md border border-border/80 bg-card" />
        <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div className="h-96 animate-pulse rounded-md border border-border/80 bg-card" />
          <div className="h-96 animate-pulse rounded-md border border-border/80 bg-card" />
        </div>
      </AdminPage>
    );
  }
  if (q.isError) {
    return (
      <AdminPage>{header}
        <EmptyState icon={Ban} title="Could not load the moderation queue" description={q.error instanceof Error ? q.error.message : "Please try again."} />
        <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-md" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>
      </AdminPage>
    );
  }

  const dialogItem = dialog ? list.find((x) => x.id === dialog.id) : undefined;

  return (
    <AdminPage>
      {header}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Pending approval" value={counts.pending} icon={Clock} tone="amber" hint="awaiting review" />
        <StatCard label="Auto-flagged" value={flaggedCount} icon={AlertTriangle} tone="rose" hint="need a closer look" />
        <StatCard label="Suspended services" value={counts.reported} icon={Flag} tone="violet" />
        <StatCard label="Decided this session" value={decided.length} icon={History} tone="emerald" />
      </div>

      <div className="flex flex-col gap-3 rounded-md border border-border/80 bg-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <FilterPills<ModerationTab>
          value={tab}
          onChange={(v) => { setTab(v); setActiveId(null); setSelected([]); }}
          items={[
            { value: "pending", label: "Pending approval", count: counts.pending },
            { value: "reported", label: "Reported services", count: counts.reported },
          ]}
        />
        {tab === "pending" && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border/80 bg-muted/30 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/60">
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-primary"
                checked={flaggedOnly}
                onChange={(e) => { setFlaggedOnly(e.target.checked); setActiveId(null); setSelected([]); }}
              />
              Flagged only
            </label>
            <div className="hidden items-center gap-2.5 border-l border-border/70 pl-3 text-xs text-muted-foreground xl:flex">
              <Keyboard className="h-3.5 w-3.5 shrink-0" />
              <span className="inline-flex items-center gap-1"><kbd className="rounded border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">↑↓</kbd> Navigate</span>
              <span className="inline-flex items-center gap-1"><kbd className="rounded border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">A</kbd> Approve</span>
              <span className="inline-flex items-center gap-1"><kbd className="rounded border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">R</kbd> Reject</span>
              <span className="inline-flex items-center gap-1"><kbd className="rounded border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">C</kbd> Changes</span>
            </div>
          </div>
        )}
      </div>

      {list.length === 0 || !active ? (
        <EmptyState icon={CheckCircle2} title={tab === "pending" ? (flaggedOnly ? "No flagged services" : "Queue is clear") : "No suspended services"} description="Nothing needs your attention right now." />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <aside className="overflow-hidden rounded-md border border-border/70 bg-card xl:sticky xl:top-24">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-5 py-4">
              <h3 className="text-base font-bold">{tab === "pending" ? "Review queue" : "Suspended"}</h3>
              <div className="flex items-center gap-2">
                {tab === "pending" && selected.length > 0 && <Button size="sm" className="h-8 gap-1.5 rounded-lg" disabled={bulkBusy} onClick={bulkApprove}>{bulkBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}Approve ({selected.length})</Button>}
                <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border">{list.length} item{list.length > 1 ? "s" : ""}</span>
              </div>
            </div>
            <ul className="max-h-[560px] divide-y divide-border/50 overflow-y-auto">
              {list.map((x) => {
                const on = x.id === active.id;
                const img = cover(x);
                return (
                  <li key={x.id} className={cn("flex items-center", on ? "bg-primary/5" : "hover:bg-muted/40")}>
                    {tab === "pending" && <input type="checkbox" aria-label={`Select ${x.title}`} className="ml-4 h-4 w-4 shrink-0 accent-primary" checked={selected.includes(x.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, x.id] : s.filter((i) => i !== x.id)))} />}
                    <button type="button" onClick={() => setActiveId(x.id)} className="flex min-w-0 flex-1 items-center gap-3.5 px-4 py-3.5 text-left transition-colors">
                      <span className={cn("h-12 w-1 shrink-0 rounded-full", on ? "bg-primary" : "bg-transparent")} />
                      {img
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={img} alt="" className="h-14 w-14 shrink-0 rounded-md object-cover" />
                        : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"><ImageOff className="h-5 w-5" /></span>}
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm", on ? "font-bold" : "font-semibold")}>{x.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{bizName(x)}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs"><span className="font-bold">{money(x.price)}</span>
                          {tab === "pending" && (x.checks.length
                            ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-600"><AlertTriangle className="h-3 w-3" />{x.checks.length} flag{x.checks.length > 1 ? "s" : ""}</span>
                            : <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-600"><CheckCircle2 className="h-3 w-3" />Clean</span>)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {(() => {
            const s = active;
            const failed = new Map(s.checks.map((c) => [c.key, c]));
            const passed = CHECK_KEYS.filter((k) => !failed.has(k)).length;
            const img = cover(s);
            return (
              <section className="overflow-hidden rounded-md border border-border/70 bg-card">
                <div className="relative aspect-[16/7] overflow-hidden bg-muted">
                  {img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt={s.title} className="h-full w-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute left-5 top-5 flex gap-2"><span className="rounded-full bg-background/95 px-1.5 py-1 backdrop-blur"><StatusBadge status={s.status} /></span><span className="rounded-full bg-background/95 px-3 py-1.5 text-xs font-bold backdrop-blur">{s.category?.name ?? "Uncategorised"}</span></div>
                  <div className="absolute inset-x-6 bottom-5 flex flex-wrap items-end justify-between gap-3 text-white">
                    <div className="min-w-0"><h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{s.title}</h2><p className="mt-1 text-sm text-white/80">{bizName(s)}{s.subCategory ? ` · ${s.subCategory.name}` : ""}</p></div>
                    <p className="text-3xl font-extrabold">{money(s.price)}</p>
                  </div>
                </div>

                <div className="space-y-6 p-6 sm:p-8">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[["Duration", durationLabel(s.duration)], ["Submitted", s.submittedAt ? shortDate(s.submittedAt) : "—"], ["Business", bizName(s)], ["Service ID", s.id]].map(([k, v]) => (
                      <div key={k} className="min-w-0 rounded-md bg-muted/40 p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 truncate text-sm font-bold">{v}</p></div>
                    ))}
                  </div>

                  {s.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto">
                      {s.images.map((im) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={im.id} src={im.url} alt="" className="h-16 w-24 shrink-0 rounded-md object-cover" />
                      ))}
                    </div>
                  )}

                  <div>
                    <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">Description</h3>
                    <RichText html={s.description} className="text-base leading-relaxed text-muted-foreground" />
                  </div>

                  {tab === "reported" && s.flagReason && !isRichTextEmpty(s.flagReason) && (
                    <div className="flex items-start gap-2.5 rounded-md border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-700 dark:text-rose-400"><Flag className="mt-0.5 h-4 w-4 shrink-0" /><div><span className="font-bold">{s.flagType ? FLAG_LABEL[s.flagType] ?? s.flagType : "Flagged"}: </span><RichText html={s.flagReason} /></div></div>
                  )}

                  {tab === "pending" && (
                    <div className="rounded-md border border-border/70">
                      <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-3.5">
                        <h3 className="text-sm font-bold">Automatic checks</h3>
                        <span className={cn("rounded-full px-3 py-1 text-xs font-bold", passed === CHECK_KEYS.length ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600")}>{passed} / {CHECK_KEYS.length} passed</span>
                      </div>
                      <ul className="divide-y divide-border/50">
                        {CHECK_KEYS.map((k) => {
                          const bad = failed.get(k);
                          const Icon = CHECK_ICON[k];
                          return (
                            <li key={k} className="flex items-center gap-3.5 px-5 py-3.5">
                              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-md", bad ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600")}>{bad ? <Icon className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}</span>
                              <span className={cn("text-sm", bad ? "font-semibold" : "text-muted-foreground")}>{bad ? bad.label : CHECK_OK[k]}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-6">
                    {tab === "pending" ? (<>
                      <Button className="h-12 gap-2 rounded-md px-6 font-semibold" disabled={act.isPending} onClick={() => decide(s, "approve", "Approved")}>{act.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Approve</Button>
                      <Button variant="outline" className="h-12 gap-2 rounded-md px-6 font-semibold" onClick={() => setDialog({ id: s.id, kind: "request-changes" })}><AlertTriangle className="h-4 w-4" />Request changes</Button>
                      <Button variant="outline" className="h-12 gap-2 rounded-md border-rose-500/40 px-6 font-semibold text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setDialog({ id: s.id, kind: "reject" })}><XCircle className="h-4 w-4" />Reject</Button>
                    </>) : (
                      <Button className="h-12 gap-2 rounded-md px-6 font-semibold" disabled={act.isPending} onClick={() => decide(s, "reinstate", "Reinstated")}>{act.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Reinstate</Button>
                    )}
                    <Button asChild variant="ghost" className="ml-auto h-12 rounded-md"><Link href={`/services/${s.id}`}>Full details</Link></Button>
                  </div>
                </div>
              </section>
            );
          })()}
        </div>
      )}

      {decided.length > 0 && (
        <section className="overflow-hidden rounded-md border border-border/70 bg-card">
          <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-4"><History className="h-5 w-5 text-primary" /><h3 className="text-base font-bold">Decided this session</h3></div>
          <ul className="divide-y divide-border/60 px-6">
            {decided.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-3.5 text-sm"><span className="truncate font-medium">{d.title}</span>
                <Badge variant={d.result === "Approved" || d.result === "Reinstated" ? "success" : d.result === "Rejected" ? "danger" : "warning"} className="px-3 py-1 text-xs">{d.result}</Badge></li>
            ))}
          </ul>
        </section>
      )}

      {dialog && dialogItem && (
        <DecisionDialog key={dialog.kind} noteRequired destructive={dialog.kind === "reject"} pending={act.isPending}
          title={dialog.kind === "reject" ? "Reject this service?" : "Request changes"}
          description={dialog.kind === "reject" ? "It returns to draft and the provider is told why." : "It returns to draft; the provider can edit and resubmit."}
          confirmLabel={dialog.kind === "reject" ? "Reject" : "Send request"} onCancel={() => setDialog(null)}
          onConfirm={(reason) => decide(dialogItem, dialog.kind, dialog.kind === "reject" ? "Rejected" : "Changes requested", reason, () => setDialog(null))} />
      )}
    </AdminPage>
  );
}
