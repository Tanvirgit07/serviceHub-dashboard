"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { money } from "@/components/admin/ui";
import type { ApiAdminRefund } from "@/features/payments/api";

export function ApproveRefundDialog({ refund, pending, error, onCancel, onConfirm }: {
  refund: ApiAdminRefund; pending: boolean; error: string | null;
  onCancel: () => void; onConfirm: (note: string | undefined, amount?: number) => void;
}) {
  const maxAmount = Math.max(0, Math.round((refund.originalAmount - refund.payment.refundedAmount) * 100) / 100);
  const initialPct = maxAmount > 0 ? Math.min(100, Math.round((refund.amount / maxAmount) * 10000) / 100) : 100;
  const [percent, setPercent] = useState(String(initialPct));
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const parsedPct = Number(percent);
  const validPct = Number.isFinite(parsedPct) && parsedPct > 0 && parsedPct <= 100;
  const computedAmount = validPct ? Math.min(maxAmount, Math.round(maxAmount * parsedPct) / 100) : 0;
  const isAdjusted = validPct && Math.abs(computedAmount - refund.amount) > 0.009;

  const submit = () => {
    if (!Number.isFinite(parsedPct) || parsedPct <= 0 || parsedPct > 100) {
      return setErr("Enter a percentage between 1 and 100.");
    }
    if (computedAmount <= 0 || computedAmount > maxAmount) {
      return setErr(`Calculated amount must be between 0.01 and ${money(maxAmount)}.`);
    }
    setErr(null);
    onConfirm(note.trim() || undefined, isAdjusted ? computedAmount : undefined);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onCancel()}>
      <DialogContent className="sm:max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle>Approve {refund.number}?</DialogTitle>
          <DialogDescription>
            Customer requested {money(refund.amount)} (out of {money(maxAmount)}). Choose the refund percentage (1–100%).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="approve-refund-percent">Refund percentage (%)</Label>
              <div className="flex gap-1.5">
                {[25, 50, 75, 100].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setPercent(String(p)); setErr(null); }}
                    className={`rounded-lg border px-2 py-0.5 text-xs font-semibold transition-colors ${Number(percent) === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted/40 hover:bg-muted"}`}
                  >
                    {p}%
                  </button>
                ))}
              </div>
            </div>
            <Input
              id="approve-refund-percent"
              type="number"
              min={1}
              max={100}
              step="any"
              value={percent}
              onChange={(e) => { setPercent(e.target.value); setErr(null); }}
              placeholder="100"
            />
            {validPct && (
              <p className={`text-xs font-medium ${isAdjusted ? "text-amber-600" : "text-muted-foreground"}`}>
                Refund amount: <b>{money(computedAmount)}</b> ({parsedPct}% of {money(maxAmount)})
                {isAdjusted && " — partial refund"}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="approve-refund-note">Note to the customer</Label>
            <Textarea
              id="approve-refund-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isAdjusted ? "Explain why a partial refund was approved" : "Optional message"}
            />
          </div>
          {(err || error) && <p className="text-xs font-medium text-rose-600">{err ?? error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={pending}>Cancel</Button>
          <Button onClick={submit} disabled={pending || !validPct}>
            {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Approve {validPct ? `${parsedPct}% (${money(computedAmount)})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
