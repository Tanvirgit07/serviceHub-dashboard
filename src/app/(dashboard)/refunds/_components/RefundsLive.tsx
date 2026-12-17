"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2, Search, ShieldCheck, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { ApiError } from "@/lib/apiClient";
import { stripHtml } from "@/lib/richText";
import { AdminPage, PageHeader, Panel, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { DateRange, LIMIT, ListState, NoteDialog, Pager, ProviderPicker, card, th, useDebounced } from "../../_finance/parts";
import type { ApiAdminRefund, RefundStatus } from "@/features/payments/api";
import { label } from "@/features/payments/adapter";
import { useAdminRefunds, useApproveRefund, useRejectRefund } from "@/features/payments/hooks";
import { ApproveRefundDialog } from "./ApproveRefundDialog";

const TABS: RefundStatus[] = ["REQUESTED", "PROCESSED", "REJECTED"];
const badge = (r: ApiAdminRefund) => <StatusBadge status={r.status === "REQUESTED" ? "PENDING" : r.status} label={label(r.status)} />;
const ageDays = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));

type Action = { id: string; mode: "approve" | "reject" };

/** Refunds queue backed by the real API (NEXT_PUBLIC_ADMIN_BACKEND_PAYMENTS=true). */
export default function RefundsLive() {
  const router = useRouter();
  const [tab, setTab] = useState<RefundStatus>("REQUESTED");
  const [provider, setProvider] = useState<{ id: string; name: string } | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<Action | null>(null);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const dSearch = useDebounced(search);
  const approve = useApproveRefund();
  const reject = useRejectRefund();

  const q = useAdminRefunds({ page, limit: LIMIT, status: tab, search: dSearch.trim() || undefined, providerId: provider?.id, from: from || undefined, to: to || undefined, sort: "oldest" });
  const counts = q.data?.meta?.counts ?? {};
  const totals = q.data?.meta?.totals;
  const rows = q.data?.data ?? [];
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const find = (id: string | null) => rows.find((r) => r.id === id) ?? null;
  const target = find(action?.id ?? null);

  const closeAction = () => { setAction(null); setGatewayError(null); };
  const confirm = (note: string | undefined, amount?: number) => {
    if (!action) return;
    const done = { onSuccess: () => closeAction() };
    if (action.mode === "approve") approve.mutate({ id: action.id, note, amount }, { ...done, onError: (e) => setGatewayError(e instanceof ApiError && e.status === 502 ? "Gateway refused — the request stays open, try again." : null) });
    else reject.mutate({ id: action.id, note: note ?? "" }, done);
  };

  return (
    <AdminPage>
      <PageHeader title="Refunds" description="Review refund requests. Approving sends the money back to the customer through the payment gateway." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Awaiting decision" value={counts.REQUESTED ?? 0} icon={Undo2} tone="amber" hint={money(totals?.requested ?? 0)} />
        <StatCard label="Rejected" value={counts.REJECTED ?? 0} icon={CheckCheck} tone="rose" />
        <StatCard label="Refunded to customers" value={money(totals?.processed ?? 0)} icon={ShieldCheck} tone="emerald" hint={`${counts.PROCESSED ?? 0} refunds`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Tabs value={tab} onChange={(v) => { setTab(v as RefundStatus); setPage(1); }} items={TABS.map((s) => ({ value: s, label: label(s), count: counts[s] ?? 0 }))} />
          <div className={card}>
            <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-xs">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Search refund, order, customer…" aria-label="Search" className="h-12 rounded-xl bg-muted/30 pl-11 text-sm" />
              </div>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <ProviderPicker value={provider} onChange={reset(setProvider)} />
                <DateRange from={from} to={to} onFrom={reset(setFrom)} onTo={reset(setTo)} what="Requested" />
                {q.isFetching && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
              </div>
            </div>
            <ListState q={q} rows={rows.length} noun="refunds">
              <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
                <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Refund</th><th className={th}>Customer</th><th className={th}>Reason</th><th className={th}>Requested by</th><th className={`${th} text-right`}>Amount</th><th className={th}>Age</th><th className={th}>Status</th><th className={th} /></tr></thead>
                <tbody>{rows.map((r) => {
                  const a = ageDays(r.createdAt); const late = r.status === "REQUESTED" && a >= 3;
                  return (
                    <tr key={r.id} onClick={() => router.push(`/refunds/${r.id}`)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                      <td className="px-5 py-4"><Link href={`/refunds/${r.id}`} onClick={(e) => e.stopPropagation()} className="block font-semibold hover:underline">{r.number}</Link><Link href={`/orders/${r.order.id}`} onClick={(e) => e.stopPropagation()} className="text-xs text-primary hover:underline">{r.order.number}</Link></td>
                      <td className="px-5 py-4"><p className="text-sm font-semibold">{r.customer.name}</p><p className="text-xs text-muted-foreground">Provider: {r.provider.name}</p></td>
                      <td className="px-5 py-4"><span className="line-clamp-2 max-w-[240px] text-sm text-muted-foreground">{stripHtml(r.reason)}</span></td>
                      <td className="px-5 py-4 text-sm">{label(r.requestedByRole)}</td>
                      <td className="px-5 py-4 text-right"><p className="font-semibold">{money(r.amount)}</p>{r.amount < r.originalAmount && <p className="text-xs text-muted-foreground">of {money(r.originalAmount)}</p>}</td>
                      <td className="px-5 py-4"><span className={late ? "text-sm font-semibold text-rose-600" : "text-sm text-muted-foreground"}>{a === 0 ? "Today" : `${a}d`}{late && " · overdue"}</span></td>
                      <td className="px-5 py-4">{badge(r)}{r.failureReason && r.status === "REQUESTED" && <p className="mt-1 text-xs text-rose-600">Gateway refused</p>}</td>
                      <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        {r.status === "REQUESTED" && <div className="flex justify-end gap-1.5"><Button size="sm" onClick={() => setAction({ id: r.id, mode: "approve" })}>Approve</Button><Button size="sm" variant="outline" onClick={() => setAction({ id: r.id, mode: "reject" })}>Reject</Button></div>}
                      </td>
                    </tr>);
                })}</tbody></table></div>
            </ListState>
            <Pager meta={q.data?.meta} page={page} onPage={setPage} />
          </div>
        </div>
        <Panel title="How refunds work" description="Money moves through the gateway" className="h-fit">
          <ul className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <li><span className="font-semibold text-foreground">Approve</span> — the refund is sent back to the customer via the gateway and recorded in the ledger.</li>
            <li><span className="font-semibold text-foreground">Gateway refused</span> — the request stays open with the failure reason; you can try again.</li>
            <li><span className="font-semibold text-foreground">Reject</span> — a note is required and is shown to the customer.</li>
            <li>Cancelling a paid order opens a full refund request automatically.</li>
          </ul>
        </Panel>
      </div>

      {action && target && action.mode === "approve" && (
        <ApproveRefundDialog
          refund={target}
          pending={approve.isPending}
          error={gatewayError ?? (target.failureReason ? `Last gateway attempt failed: ${target.failureReason}` : null)}
          onCancel={closeAction}
          onConfirm={confirm}
        />
      )}
      {action && target && action.mode === "reject" && (
        <NoteDialog title={`Reject ${target.number}`} fieldLabel="Reason for rejection" placeholder="Explain to the customer why the refund is declined" confirmLabel="Reject refund" destructive required pending={reject.isPending}
          description={`${money(target.amount)} · ${target.customer.name} · ${target.order.number}`} onCancel={closeAction} onConfirm={confirm} />
      )}
    </AdminPage>
  );
}
