"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Panel, StatusBadge, money } from "@/components/admin/ui";
import { DateRange, LIMIT, ListState, Pager, card, th } from "../../_finance/parts";
import { LEDGER_ACCOUNTS, LEDGER_KINDS, dateTime, label, loadMessage } from "@/features/payments/adapter";
import { useLedger, useLedgerIntegrity } from "@/features/payments/hooks";

function Integrity() {
  const q = useLedgerIntegrity();
  const d = q.data;
  return (
    <Panel title="Ledger integrity" description="Debits must always equal credits"
      action={d ? <span className={`inline-flex items-center gap-1.5 text-sm font-bold ${d.balanced ? "text-emerald-600" : "text-rose-600"}`}>{d.balanced ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{d.balanced ? "Balanced" : "Not balanced"}</span> : undefined}>
      {q.isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-20 animate-pulse rounded bg-muted" />
                <div className="h-5 w-24 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
          <div className="space-y-2 rounded-md border border-border/70 p-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-9 animate-pulse rounded bg-muted" />
            ))}
          </div>
        </div>
      ) : !d ? <p className="text-sm text-muted-foreground">{loadMessage(q.error)}</p> : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4 text-sm">
            <div><p className="text-xs text-muted-foreground">Total debits</p><p className="font-bold">{money(d.totalDebits)}</p></div>
            <div><p className="text-xs text-muted-foreground">Total credits</p><p className="font-bold">{money(d.totalCredits)}</p></div>
            <div><p className="text-xs text-muted-foreground">Difference</p><p className={`font-bold ${d.balanced ? "" : "text-rose-600"}`}>{money(d.difference)}</p></div>
            <div><p className="text-xs text-muted-foreground">Entries</p><p className="font-bold">{d.entries}</p></div>
          </div>
          {d.unbalancedTransactions.length > 0 && (
            <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">Unbalanced transactions: {d.unbalancedTransactions.map((t) => `${t.transactionId.slice(0, 8)} (${money(t.difference)})`).join(", ")}</p>
          )}
          <div className="overflow-x-auto rounded-md border border-border/70"><table className="w-full min-w-[480px] text-left text-sm">
            <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className="px-4 py-3">Account</th><th className="px-4 py-3 text-right">Debits</th><th className="px-4 py-3 text-right">Credits</th><th className="px-4 py-3 text-right">Balance</th></tr></thead>
            <tbody>{d.accounts.map((a) => (<tr key={a.account} className="border-b border-border/50 last:border-0"><td className="px-4 py-3">{label(a.account)}</td><td className="px-4 py-3 text-right">{money(a.debits)}</td><td className="px-4 py-3 text-right">{money(a.credits)}</td><td className="px-4 py-3 text-right font-semibold">{money(a.balance)}</td></tr>))}</tbody></table></div>
        </div>)}
    </Panel>
  );
}

/** Read-only ledger: integrity card + filtered, server-paginated entries. */
export default function LedgerPanel() {
  const [account, setAccount] = useState("all");
  const [kind, setKind] = useState("all");
  const [direction, setDirection] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const pick = (v: string) => (v === "all" ? undefined : v);
  const q = useLedger({ page, limit: LIMIT, account: pick(account), kind: pick(kind), direction: pick(direction), from: from || undefined, to: to || undefined });
  const rows = q.data?.data ?? [];
  return (
    <div className="space-y-6">
      <Integrity />
      <div className={card}>
        <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-4">
          <Select value={account} onValueChange={reset(setAccount)}><SelectTrigger aria-label="Account" className="h-9 min-w-[180px] rounded-md text-sm"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Account: All</SelectItem>{LEDGER_ACCOUNTS.map((a) => <SelectItem key={a} value={a}>{label(a)}</SelectItem>)}</SelectContent></Select>
          <Select value={kind} onValueChange={reset(setKind)}><SelectTrigger aria-label="Kind" className="h-9 min-w-[170px] rounded-md text-sm"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Kind: All</SelectItem>{LEDGER_KINDS.map((k) => <SelectItem key={k} value={k}>{label(k)}</SelectItem>)}</SelectContent></Select>
          <Select value={direction} onValueChange={reset(setDirection)}><SelectTrigger aria-label="Direction" className="h-9 min-w-[150px] rounded-md text-sm"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Direction: All</SelectItem><SelectItem value="DEBIT">Debit</SelectItem><SelectItem value="CREDIT">Credit</SelectItem></SelectContent></Select>
          <DateRange from={from} to={to} onFrom={reset(setFrom)} onTo={reset(setTo)} />
        </div>
        <ListState q={q} rows={rows.length} noun="ledger entries">
          <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left text-sm">
            <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className={th}>Date</th><th className={th}>Kind</th><th className={th}>Account</th><th className={th}>Direction</th><th className={`${th} text-right`}>Amount</th><th className={th}>Description</th><th className={th}>Tx</th></tr></thead>
            <tbody>{rows.map((l) => (
              <tr key={l.id} className="border-b border-border/50 last:border-0">
                <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{dateTime(l.createdAt)}</td><td className="px-5 py-3">{label(l.kind)}</td><td className="px-5 py-3">{label(l.account)}</td>
                <td className="px-5 py-3"><StatusBadge status={l.direction === "CREDIT" ? "PAID" : "PENDING"} label={label(l.direction)} /></td>
                <td className="px-5 py-3 text-right font-semibold">{money(l.amount)}</td><td className="max-w-[280px] px-5 py-3 text-muted-foreground">{l.description}</td><td className="px-5 py-3 font-mono text-xs text-muted-foreground">{l.transactionId.slice(0, 8)}</td>
              </tr>))}</tbody></table></div>
        </ListState>
        <Pager meta={q.data?.meta} page={page} onPage={setPage} />
      </div>
    </div>
  );
}
