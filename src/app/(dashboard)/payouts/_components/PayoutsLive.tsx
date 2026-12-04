"use client";

import { useState } from "react";
import { Banknote, CheckCheck, Landmark, Loader2, Lock, Search, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, PageHeader, Panel, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { DateRange, LIMIT, ListState, NoteDialog, Pager, ProviderPicker, card, th, useDebounced } from "../../_finance/parts";
import type { ApiAdminPayout, PayoutStatus } from "@/features/payments/api";
import { dateTime, label, loadMessage } from "@/features/payments/adapter";
import { useAdminPayout, useAdminPayouts, useApprovePayout, useAutoPayBatch, useAutoPayPayout, useMarkPayoutPaid, useRejectPayout } from "@/features/payments/hooks";

const TABS: PayoutStatus[] = ["REQUESTED", "APPROVED", "PROCESSING", "PAID", "REJECTED"];
const badge = (p: { status: PayoutStatus }) => <StatusBadge status={p.status === "REQUESTED" ? "PENDING" : p.status} label={label(p.status)} />;
const canReject = (s: PayoutStatus) => s === "REQUESTED" || s === "APPROVED";

type Action = { p: ApiAdminPayout; mode: "approve" | "reject" | "paid" };

function Detail({ id, onClose, onAction, onAutoPay, autoPaying }: { id: string; onClose: () => void; onAction: (a: Action) => void; onAutoPay: (id: string) => void; autoPaying: boolean }) {
  const q = useAdminPayout(id);
  const p = q.data;
  const b = p?.providerBalance;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-xl gap-0 overflow-y-auto rounded-3xl p-0">
        <DialogHeader className="border-b border-border/60 bg-muted/30 px-6 py-5">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold">{p?.number ?? "Payout"}{p && badge(p)}</DialogTitle>
          <DialogDescription>{p ? `${money(p.amount)} requested by ${p.provider.name}` : "Loading…"}</DialogDescription>
        </DialogHeader>
        {q.isLoading ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          : !p ? <p className="px-6 py-10 text-center text-sm text-muted-foreground">{loadMessage(q.error)}</p> : (
          <div className="space-y-6 px-6 py-6">
            {b && (
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-2xl border border-border/70 p-3"><p className="text-xs text-muted-foreground">Available</p><p className="font-bold">{money(b.available)}</p></div>
                <div className="rounded-2xl border border-border/70 p-3"><p className="text-xs text-muted-foreground">Pending</p><p className="font-bold">{money(b.pending)}</p></div>
                <div className="rounded-2xl border border-border/70 p-3"><p className="text-xs text-muted-foreground">Reserved</p><p className="font-bold">{money(b.reserved)}</p></div>
              </div>
            )}
            <DetailList items={[
              { label: "Provider", value: `${p.provider.name} · ${p.provider.email}` },
              { label: "Payout method", value: <span className="inline-flex items-center gap-1.5"><Landmark className="h-4 w-4 text-muted-foreground" />{p.method.label} · {p.method.type} · {p.method.masked}</span> },
              { label: "Requested", value: dateTime(p.requestedAt) },
              ...(p.decidedAt ? [{ label: "Decision", value: `${dateTime(p.decidedAt)}${p.decidedBy ? ` by ${p.decidedBy.name}` : ""}` }] : []),
              ...(p.decisionNote ? [{ label: "Decision note", value: p.decisionNote }] : []),
              ...(p.processedAt ? [{ label: "Paid", value: dateTime(p.processedAt) }] : []),
              ...(p.reference ? [{ label: "Reference", value: p.reference }] : []),
            ]} />
            <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-xs text-muted-foreground"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />Full account numbers are never shown to admins. To send the money, ask the provider or use your bank portal, then enter the transfer reference with “Mark as paid”.</p>
          </div>)}
        <DialogFooter className="gap-2 border-t border-border/60 bg-muted/30 px-6 py-4 sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {p && (p.status === "REQUESTED" || p.status === "APPROVED") && (
              <Button className="h-10 gap-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700" disabled={autoPaying} onClick={() => onAutoPay(p.id)}>
                {autoPaying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                Auto-Pay Now
              </Button>
            )}
            {p?.status === "REQUESTED" && <Button variant="outline" className="h-10 rounded-xl" onClick={() => onAction({ p, mode: "approve" })}>Approve</Button>}
            {p?.status === "APPROVED" && <Button variant="outline" className="h-10 rounded-xl" onClick={() => onAction({ p, mode: "paid" })}>Mark as paid</Button>}
            {p && canReject(p.status) && <Button variant="outline" className="h-10 rounded-xl" onClick={() => onAction({ p, mode: "reject" })}>Reject</Button>}
          </div>
          <Button variant="outline" className="h-10 rounded-xl" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Payouts queue backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_PAYMENTS=true). */
export default function PayoutsLive() {
  const [tab, setTab] = useState<PayoutStatus>("REQUESTED");
  const [provider, setProvider] = useState<{ id: string; name: string } | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dSearch = useDebounced(search);
  const approve = useApprovePayout();
  const reject = useRejectPayout();
  const markPaid = useMarkPayoutPaid();
  const autoPay = useAutoPayPayout();
  const autoPayBatch = useAutoPayBatch();

  const q = useAdminPayouts({ page, limit: LIMIT, status: tab, search: dSearch.trim() || undefined, providerId: provider?.id, from: from || undefined, to: to || undefined });
  const counts = q.data?.meta?.counts ?? {};
  const totals = q.data?.meta?.totals;
  const rows = q.data?.data ?? [];
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const start = (a: Action) => { setError(null); setAction(a); };
  const close = () => { setAction(null); setError(null); };

  const confirm = (note: string | undefined) => {
    if (!action) return;
    const cb = { onSuccess: () => { close(); setOpenId(null); }, onError: (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong") };
    const id = action.p.id;
    if (action.mode === "approve") approve.mutate({ id, note }, cb);
    else if (action.mode === "reject") reject.mutate({ id, note: note ?? "" }, cb);
    else markPaid.mutate({ id, reference: note ?? "" }, cb);
  };
  const pending = approve.isPending || reject.isPending || markPaid.isPending || autoPay.isPending || autoPayBatch.isPending;
  const openCount = (counts.REQUESTED ?? 0) + (counts.APPROVED ?? 0);

  return (
    <AdminPage>
      <PageHeader
        title="Payouts"
        description="Auto-pay withdrawals in one click via Payout Gateway, or approve and mark them paid manually."
        actions={
          openCount > 0 ? (
            <Button
              disabled={pending}
              onClick={() => autoPayBatch.mutate()}
              className="gap-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {autoPayBatch.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              Auto-Pay All Open ({openCount})
            </Button>
          ) : undefined
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Open payouts" value={money(totals?.open ?? 0)} icon={Banknote} tone="amber" hint={`${(counts.REQUESTED ?? 0) + (counts.APPROVED ?? 0) + (counts.PROCESSING ?? 0)} requests`} />
        <StatCard label="Awaiting transfer" value={counts.APPROVED ?? 0} icon={Landmark} hint="approved, not yet paid" />
        <StatCard label="Paid out" value={money(totals?.paid ?? 0)} icon={CheckCheck} tone="emerald" hint={`${counts.PAID ?? 0} payouts`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Tabs value={tab} onChange={(v) => { setTab(v as PayoutStatus); setPage(1); }} items={TABS.map((s) => ({ value: s, label: label(s), count: counts[s] ?? 0 }))} />
          <div className={card}>
            <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-xs">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search payout, provider, reference…" aria-label="Search" className="h-12 rounded-xl bg-muted/30 pl-11 text-sm" />
              </div>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <ProviderPicker value={provider} onChange={reset(setProvider)} />
                <DateRange from={from} to={to} onFrom={reset(setFrom)} onTo={reset(setTo)} what="Requested" />
                {q.isFetching && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
              </div>
            </div>
            <ListState q={q} rows={rows.length} noun="payouts">
              <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left text-sm">
                <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Payout</th><th className={th}>Provider</th><th className={th}>Method</th><th className={`${th} text-right`}>Amount</th><th className={th}>Requested</th><th className={th}>Status</th><th className={th} /></tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                    <td className="px-5 py-4"><p className="font-semibold">{r.number}</p><p className="text-xs text-muted-foreground">{r.reference ?? "—"}</p></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold">{r.provider.name}</p>
                        {r.provider.stripeConnected && (
                          <span className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                            Stripe Connect
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{r.provider.email}</p>
                    </td>
                    <td className="px-5 py-4"><span className="inline-flex items-center gap-1.5 text-sm"><Landmark className="h-4 w-4 text-muted-foreground" />{r.method.type} {r.method.masked}</span></td>
                    <td className="px-5 py-4 text-right font-semibold">{money(r.amount)}</td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">{dateTime(r.requestedAt)}</td>
                    <td className="px-5 py-4">{badge(r)}</td>
                    <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5">
                        {(r.status === "REQUESTED" || r.status === "APPROVED") && (
                          <Button
                            size="sm"
                            disabled={pending}
                            className="gap-1 bg-emerald-600 text-white hover:bg-emerald-700"
                            onClick={() => autoPay.mutate(r.id)}
                          >
                            <Zap className="h-3.5 w-3.5" />
                            Auto-Pay
                          </Button>
                        )}
                        {r.status === "REQUESTED" && <Button size="sm" variant="outline" onClick={() => start({ p: r, mode: "approve" })}>Approve</Button>}
                        {r.status === "APPROVED" && <Button size="sm" variant="outline" onClick={() => start({ p: r, mode: "paid" })}>Mark as paid</Button>}
                        {canReject(r.status) && <Button size="sm" variant="outline" onClick={() => start({ p: r, mode: "reject" })}>Reject</Button>}
                      </div>
                    </td>
                  </tr>))}</tbody></table></div>
            </ListState>
            <Pager meta={q.data?.meta} page={page} onPage={setPage} />
          </div>
        </div>
        <Panel title="Payout rules" description="Configured in Settings → Commission" className="h-fit">
          <ul className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <li><span className="font-semibold text-foreground">Approve</span> reserves the amount from the provider&apos;s balance.</li>
            <li><span className="font-semibold text-foreground">Mark as paid</span> needs the transfer reference and posts the ledger entries.</li>
            <li><span className="font-semibold text-foreground">Account numbers</span> are masked for admins. Ask the provider or use your bank portal.</li>
            <li>Minimum payout and schedule are managed in Settings.</li>
          </ul>
        </Panel>
      </div>

      {openId && !action && <Detail id={openId} onClose={() => setOpenId(null)} onAction={start} onAutoPay={(id) => autoPay.mutate(id, { onSuccess: () => setOpenId(null) })} autoPaying={autoPay.isPending} />}
      {action?.mode === "approve" && (
        <NoteDialog title={`Approve ${action.p.number}?`} description={`${money(action.p.amount)} for ${action.p.provider.name}. The amount is reserved from their balance until you mark it as paid.`} fieldLabel="Note to the provider" confirmLabel="Approve payout" pending={pending} error={error} onCancel={close} onConfirm={confirm} />
      )}
      {action?.mode === "reject" && (
        <NoteDialog title={`Reject ${action.p.number}`} description={`${money(action.p.amount)} for ${action.p.provider.name}`} fieldLabel="Reason shown to the provider" confirmLabel="Reject payout" destructive required pending={pending} error={error} onCancel={close} onConfirm={confirm} />
      )}
      {action?.mode === "paid" && (
        <NoteDialog title={`Mark ${action.p.number} as paid`} single required minLength={3} maxLength={80} fieldLabel="Transfer reference" placeholder="e.g. bank transaction ID" confirmLabel="Mark as paid" pending={pending} error={error} onCancel={close} onConfirm={confirm}
          description={`Confirm that ${money(action.p.amount)} was sent to ${action.p.provider.name} (${action.p.method.type} ${action.p.method.masked}). This posts the ledger entries and cannot be undone. The balance is re-checked first.`} />
      )}
    </AdminPage>
  );
}
