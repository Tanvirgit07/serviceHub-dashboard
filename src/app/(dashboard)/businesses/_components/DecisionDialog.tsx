"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Verify / reject / suspend / reactivate dialog. The note is shown to the provider. */
export default function DecisionDialog({ title, description, confirmLabel, destructive, noteRequired, pending, onCancel, onConfirm }: {
  title: string; description?: string; confirmLabel: string; destructive?: boolean; noteRequired?: boolean; pending?: boolean;
  onCancel: () => void; onConfirm: (note: string | undefined) => void;
}) {
  const [note, setNote] = useState("");
  const submit = () => {
    const trimmed = note.trim();
    if (noteRequired && trimmed.length < 3) return toast.error("Write a message to the provider (at least 3 characters)");
    onConfirm(trimmed ? trimmed : undefined);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onCancel()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-md p-0 sm:max-w-xl">
        <DialogHeader className="border-b border-border/60 bg-muted/20 px-6 py-4 text-left">
          <DialogTitle className="text-lg font-bold tracking-tight">{title}</DialogTitle>
          {description && <DialogDescription className="text-xs sm:text-sm">{description}</DialogDescription>}
        </DialogHeader>
        <div className="px-6 py-5">
          <div className="space-y-2.5">
            <Label htmlFor="decision-note" className="block text-sm font-semibold">
              Message to the provider {!noteRequired && <span className="font-normal text-muted-foreground">(optional)</span>}
            </Label>
            <Textarea
              id="decision-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="Write a clear message — the provider will see this."
              className="min-h-[112px] rounded-md text-sm"
            />
          </div>
        </div>
        <DialogFooter className="gap-2 border-t border-border/60 bg-muted/20 px-6 py-3.5">
          <Button variant="outline" className="h-9 rounded-md px-4 text-sm" disabled={pending} onClick={onCancel}>Cancel</Button>
          <Button variant={destructive ? "destructive" : "default"} className="h-9 gap-2 rounded-md px-5 text-sm font-semibold" disabled={pending} onClick={submit}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
