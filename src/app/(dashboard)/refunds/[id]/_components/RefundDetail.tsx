"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import RichText from "@/components/admin/RichText";
import { AdminPage, DetailList, Panel, StatusBadge, money } from "@/components/admin/ui";
import { ApiError } from "@/lib/apiClient";
import { METHOD_LABEL, dateTime, label, loadMessage } from "@/features/payments/adapter";
import { useAdminRefund, useApproveRefund, useRejectRefund } from "@/features/payments/hooks";
import { NoteDialog } from "../../../_finance/parts";
import { ApproveRefundDialog } from "../../_components/ApproveRefundDialog";

export default function RefundDetail({ id }: { id: string }) {
  const q = useAdminRefund(id);
  const approve = useApproveRefund();
  const reject = useRejectRefund();
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const [gatewayError, setGatewayError] = useState<string | null>(null);

  const close = () => {
    setMode(null);
    setGatewayError(null);
  };

  const confirm = (note: string | undefined, amount?: number) => {
    const done = { onSuccess: () => close() };
    if (mode === "approve") {
      approve.mutate(
        { id, note, amount },
        {
          ...done,
          onError: (e) => setGatewayError(e instanceof ApiError && e.status === 502 ? "Gateway refused — the request stays open, try again." : null),
        },
      );
    } else if (mode === "reject") {
      reject.mutate({ id, note: note ?? "" }, done);
    }
  };

  if (q.isLoading) {
    return (
      <AdminPage>
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-md border border-border/80 bg-card" />
        </div>
      </AdminPage>
    );
  }

  if (q.isError || !q.data) {
    return (
      <AdminPage>
        <div className="mx-auto max-w-md space-y-4 py-16 text-center">
          <p className="text-sm text-muted-foreground">{loadMessage(q.error)}</p>
          <Button asChild variant="outline">
            <Link href="/refunds"><ArrowLeft className="mr-2 h-4 w-4" />Back to refunds</Link>
          </Button>
        </div>
      </AdminPage>
    );
  }

  const r = q.data;
  const badgeStatus = r.status === "REQUESTED" ? "PENDING" : r.status;
  const isPartial = r.amount < r.originalAmount;

  return (
    <AdminPage>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <Link href="/refunds" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to refunds
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{r.number}</h1>
            <StatusBadge status={badgeStatus} label={label(r.status)} />
          </div>
          <p className="text-sm text-muted-foreground">
            Requested {dateTime(r.createdAt)} by {r.requestedBy.name ?? "Customer"} ({label(r.requestedByRole)})
          </p>
        </div>

        {r.status === "REQUESTED" && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setMode("reject")} className="gap-1.5">
              <XCircle className="h-4 w-4" />
              Reject
            </Button>
            <Button onClick={() => setMode("approve")} className="gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              Approve refund
            </Button>
          </div>
        )}
      </div>

      {r.failureReason && r.status === "REQUESTED" && (
        <div className="flex items-start gap-3 rounded-md border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Last gateway refund attempt failed</p>
            <p className="mt-0.5">{r.failureReason}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-md border border-border/70 bg-card p-5 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">Refund amount</p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">{money(r.amount)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{isPartial ? `Partial of ${money(r.originalAmount)}` : "Full payment amount"}</p>
            </div>
            <div className="rounded-md border border-border/70 bg-card p-5 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">Original payment</p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">{money(r.originalAmount)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{METHOD_LABEL[r.payment.method]} · {r.payment.number}</p>
            </div>
            <div className="rounded-md border border-border/70 bg-card p-5 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">Already refunded</p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">{money(r.payment.refundedAmount)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Payment status: {label(r.payment.status)}</p>
            </div>
          </div>

          <Panel title="Customer's reason" description="Why this refund was requested">
            <div className="rounded-md border border-border/60 bg-muted/20 p-4 text-sm leading-relaxed">
              <RichText html={r.reason} />
            </div>
          </Panel>

          {(r.decidedAt || r.processedAt || r.decisionNote || r.gatewayRef) && (
            <Panel title="Decision & processing" description="Review outcome and gateway settlement">
              <DetailList
                items={[
                  ...(r.decidedAt ? [{ label: "Decided", value: `${dateTime(r.decidedAt)}${r.decidedBy?.name ? ` by ${r.decidedBy.name}` : ""}` }] : []),
                  ...(r.processedAt ? [{ label: "Processed", value: dateTime(r.processedAt) }] : []),
                  ...(r.decisionNote ? [{ label: "Admin note", value: r.decisionNote }] : []),
                  ...(r.gatewayRef ? [{ label: "Gateway reference", value: <span className="font-mono text-xs">{r.gatewayRef}</span> }] : []),
                ]}
              />
            </Panel>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Order & parties" description="Linked accounts and records">
            <DetailList
              items={[
                { label: "Customer", value: r.customer.name },
                { label: "Provider", value: r.provider.name },
                {
                  label: "Order",
                  value: (
                    <Link href={`/orders/${r.order.id}`} className="font-semibold text-primary hover:underline">
                      {r.order.number}
                    </Link>
                  ),
                },
                { label: "Order status", value: label(r.order.status) },
                { label: "Payment", value: `${r.payment.number} (${METHOD_LABEL[r.payment.method]})` },
              ]}
            />
          </Panel>

          <Panel title="Refund rules" description="How this decision affects the ledger">
            <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <li><span className="font-semibold text-foreground">Percentage approval:</span> You can approve 1–100% of the refundable amount if a partial refund is fairer.</li>
              <li><span className="font-semibold text-foreground">Finality:</span> Once a refund is processed, no further refund requests are allowed on this order.</li>
              <li><span className="font-semibold text-foreground">Ledger:</span> Platform commission and provider earnings reverse proportionally.</li>
            </ul>
          </Panel>
        </div>
      </div>

      {mode === "approve" && (
        <ApproveRefundDialog
          refund={r}
          pending={approve.isPending}
          error={gatewayError ?? (r.failureReason ? `Last gateway attempt failed: ${r.failureReason}` : null)}
          onCancel={close}
          onConfirm={confirm}
        />
      )}
      {mode === "reject" && (
        <NoteDialog
          title={`Reject ${r.number}`}
          fieldLabel="Reason for rejection"
          placeholder="Explain to the customer why the refund is declined"
          confirmLabel="Reject refund"
          destructive
          required
          pending={reject.isPending}
          description={`${money(r.amount)} · ${r.customer.name} · ${r.order.number}`}
          onCancel={close}
          onConfirm={(note: string | undefined) => confirm(note)}
        />
      )}
    </AdminPage>
  );
}
