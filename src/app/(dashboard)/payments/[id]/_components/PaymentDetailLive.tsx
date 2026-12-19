"use client";

import Link from "next/link";
import { Ban, CreditCard, ExternalLink, History, Landmark, ReceiptText, RefreshCw, Undo2, UserRound, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, DetailList, EmptyState, PageHeader, Panel, StatCard, StatusBadge, money } from "@/components/admin/ui";
import { METHOD_LABEL, dateTime, label, loadMessage } from "@/features/payments/adapter";
import { useAdminPayment } from "@/features/payments/hooks";
import type { ApiAdminPayment } from "@/features/payments/api";

function Breakdown({ p }: { p: ApiAdminPayment }) {
  const b = p.breakdown;
  if (!b) {
    return <p className="text-sm text-muted-foreground">The breakdown is calculated once the payment is paid.</p>;
  }
  return (
    <DetailList
      items={[
        { label: `Commission (${b.commissionRate}%)`, value: money(b.commission) },
        { label: "Platform fee", value: money(b.platformFee) },
        { label: "Tax", value: money(b.tax) },
        { label: "Provider earning", value: <span className="font-semibold text-foreground">{money(b.providerEarning)}</span> },
        { label: "Earning released", value: p.earningReleasedAt ? dateTime(p.earningReleasedAt) : "Not yet (order not completed)" },
      ]}
    />
  );
}

export default function PaymentDetailLive({ id }: { id: string }) {
  const q = useAdminPayment(id);
  const p = q.data;
  const back = { href: "/payments", label: "Back to payments" };

  if (q.isLoading) {
    return (
      <AdminPage>
        <PageHeader title="Payment" back={back} />
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="h-56 animate-pulse rounded-md border border-border/80 bg-card" />
            <div className="h-44 animate-pulse rounded-md border border-border/80 bg-card" />
          </div>
          <div className="space-y-6">
            <div className="h-44 animate-pulse rounded-md border border-border/80 bg-card" />
            <div className="h-44 animate-pulse rounded-md border border-border/80 bg-card" />
          </div>
        </div>
      </AdminPage>
    );
  }

  if (q.isError || !p) {
    return (
      <AdminPage>
        <PageHeader title="Payment" back={back} />
        <EmptyState icon={Ban} title="Could not load this payment" description={loadMessage(q.error)} />
        <div className="flex justify-center">
          <Button variant="outline" className="h-9 gap-2 rounded-md text-xs font-semibold" onClick={() => q.refetch()}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        </div>
      </AdminPage>
    );
  }

  return (
    <AdminPage>
      <PageHeader
        title={p.number}
        description={`${p.service.title} · Created ${dateTime(p.createdAt)}`}
        back={back}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={p.status} />
            <Button asChild variant="outline" className="h-9 gap-1.5 rounded-md px-3.5 text-xs font-semibold">
              <Link href={`/orders/${p.order.id}`}>
                Order {p.order.number}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Payment amount" value={money(p.amount)} icon={Wallet} />
        <StatCard
          label="Provider earning"
          value={p.breakdown ? money(p.breakdown.providerEarning) : "—"}
          icon={Landmark}
          tone="emerald"
          hint={p.earningReleasedAt ? "Released" : "Pending completion"}
        />
        <StatCard
          label="Refunded"
          value={money(p.refundedAmount)}
          icon={Undo2}
          tone="violet"
          hint={`${money(p.refundable)} refundable`}
        />
        <StatCard label="Gateway fee" value={money(p.gatewayFee)} icon={CreditCard} tone="amber" hint={METHOD_LABEL[p.method]} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Payment details" description="Transaction, gateway and receipt information">
            <DetailList
              items={[
                {
                  label: "Order",
                  value: (
                    <Link href={`/orders/${p.order.id}`} className="font-semibold text-primary hover:underline">
                      {p.order.number}
                    </Link>
                  ),
                },
                { label: "Method", value: METHOD_LABEL[p.method] },
                { label: "Gateway", value: `${p.gateway}${p.gatewayRef ? ` · ${p.gatewayRef}` : ""}` },
                { label: "Receipt no.", value: p.receiptNo ?? "—" },
                { label: "Paid at", value: p.paidAt ? dateTime(p.paidAt) : "—" },
                { label: "Refundable balance", value: money(p.refundable) },
                ...(p.failureReason ? [{ label: "Failure reason", value: <span className="text-rose-600">{p.failureReason}</span> }] : []),
              ]}
            />
          </Panel>

          <Panel title="Earnings breakdown" description="Commission, fees and provider payout split">
            <Breakdown p={p} />
          </Panel>

          <Panel title="Ledger entries" description="Double-entry accounting records for this payment" bodyClassName="p-0">
            {p.ledger.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No ledger entries yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-5 py-3.5 font-semibold">Kind</th>
                      <th className="px-5 py-3.5 font-semibold">Account</th>
                      <th className="px-5 py-3.5 font-semibold">Direction</th>
                      <th className="px-5 py-3.5 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.ledger.map((l) => (
                      <tr key={l.id} className="border-b border-border/50 last:border-0">
                        <td className="px-5 py-3.5">{label(l.kind)}</td>
                        <td className="px-5 py-3.5">{label(l.account)}</td>
                        <td className="px-5 py-3.5">{label(l.direction)}</td>
                        <td className="px-5 py-3.5 text-right font-semibold tabular-nums">{money(l.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Parties & service">
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                  <UserRound className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</p>
                  <p className="truncate font-semibold text-foreground">{p.customer.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{p.customer.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 border-t border-border/60 pt-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                  <ReceiptText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Provider & Service</p>
                  <p className="truncate font-semibold text-foreground">{p.provider.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{p.service.title}</p>
                </div>
              </div>
            </div>
          </Panel>

          <Panel
            title="Refunds"
            action={
              <Link href="/refunds" className="text-xs font-semibold text-primary hover:underline">
                Refunds queue
              </Link>
            }
          >
            {p.refunds.length === 0 ? (
              <p className="text-sm text-muted-foreground">No refunds on this payment.</p>
            ) : (
              <ul className="space-y-2.5">
                {p.refunds.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-md border border-border/80 px-3.5 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold">{r.number}</p>
                      <p className="text-xs text-muted-foreground">{dateTime(r.createdAt)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-semibold tabular-nums">{money(r.amount)}</span>
                      <StatusBadge status={r.status === "REQUESTED" ? "PENDING" : r.status} label={label(r.status)} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Gateway events">
            {p.events.length === 0 ? (
              <p className="text-sm text-muted-foreground">No gateway events recorded.</p>
            ) : (
              <ol className="space-y-3 border-l border-border pl-4">
                {p.events.map((e) => (
                  <li key={e.eventId} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                    <p className="text-sm font-semibold">
                      {e.type} <span className="font-normal text-muted-foreground">· {e.outcome}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dateTime(e.occurredAt)}
                      {e.note ? ` · ${e.note}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
