"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { isRichTextEmpty } from "@/lib/richText";
import { cn } from "@/lib/utils";

/** Filter pills with counts (active pill is solid primary). */
export function FilterPills<T extends string>({ items, value, onChange }: {
  items: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto" role="tablist">
      {items.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
            value === t.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
          {t.label}
          {t.count !== undefined && <span className={cn("rounded px-1.5 py-0.5 text-[11px] leading-none", value === t.value ? "bg-primary-foreground/20" : "bg-muted")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Section header: icon box + title (+ description) for cards. */
export function SectionTitle({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground"><Icon className="h-4 w-4" /></span>
      <div><h3 className="text-sm font-bold tracking-tight sm:text-base">{title}</h3>{description && <p className="text-xs text-muted-foreground sm:text-sm">{description}</p>}</div>
    </div>
  );
}

/** Confirm dialog whose reason/notes field is a rich-text (Quill) editor. Returns the HTML. */
export function RichConfirmDialog({ open, onOpenChange, title, description, confirmLabel = "Confirm", destructive, withReason, reasonLabel = "Reason", reasonRequired, onConfirm }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; confirmLabel?: string;
  destructive?: boolean; withReason?: boolean; reasonLabel?: string; reasonRequired?: boolean; onConfirm: (reasonHtml: string) => void;
}) {
  const [reason, setReason] = useState("");
  const blocked = !!withReason && !!reasonRequired && isRichTextEmpty(reason);
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setReason(""); }}>
      <DialogContent className={cn("rounded-md sm:max-w-lg", withReason && "sm:sm:max-w-lg")}>
        <DialogHeader><DialogTitle className="text-lg font-bold">{title}</DialogTitle>{description && <DialogDescription className="text-sm">{description}</DialogDescription>}</DialogHeader>
        {withReason && (
          <div className="space-y-2">
            <label className="text-sm font-semibold">{reasonLabel}</label>
            <RichTextEditor value={reason} onChange={setReason} placeholder="Add a short note…" minHeight={140} />
          </div>
        )}
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="h-9 rounded-md" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant={destructive ? "destructive" : "default"} disabled={blocked} className="h-9 rounded-md px-5"
            onClick={() => { onConfirm(isRichTextEmpty(reason) ? "" : reason); setReason(""); onOpenChange(false); }}>{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
