"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { isRichTextEmpty, stripHtml } from "@/lib/richText";

/** Verify / reject / suspend / reactivate dialog. The note is shown to the provider. */
export default function DecisionDialog({ title, description, confirmLabel, destructive, noteRequired, pending, onCancel, onConfirm }: {
  title: string; description?: string; confirmLabel: string; destructive?: boolean; noteRequired?: boolean; pending?: boolean;
  onCancel: () => void; onConfirm: (note: string | undefined) => void;
}) {
  const [note, setNote] = useState("");
  const submit = () => {
    if (noteRequired && stripHtml(note).length < 3) return toast.error("Write a message to the provider (at least 3 characters)");
    onConfirm(isRichTextEmpty(note) ? undefined : note);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onCancel()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-xl">
        <DialogHeader><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</DialogHeader>
        <div className="space-y-2">
          <label className="text-sm font-semibold">Message to the provider {!noteRequired && <span className="font-normal text-muted-foreground">(optional)</span>}</label>
          <RichTextEditor value={note} onChange={setNote} minHeight={140} placeholder="The provider will see this message." />
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" className="h-11 rounded-xl" disabled={pending} onClick={onCancel}>Cancel</Button>
          <Button variant={destructive ? "destructive" : "default"} className="h-11 gap-2 rounded-xl px-6" disabled={pending} onClick={submit}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
