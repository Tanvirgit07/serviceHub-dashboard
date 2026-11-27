"use client";

import { useEffect, useState } from "react";
import { Ban, ChevronLeft, ChevronRight, Inbox, Loader2, Lock, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/admin/ui";
import { isForbidden, loadMessage } from "@/features/payments/adapter";
import { useFinanceProviderOptions } from "@/features/payments/hooks";
import type { PagedMeta } from "@/features/payments/api";

export const LIMIT = 10;
export const card = "overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs";
export const th = "px-5 py-4 font-semibold";

export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Search-select over /admin/providers. */
export function ProviderPicker({ value, onChange, placeholder = "Provider…" }: { value: { id: string; name: string } | null; onChange: (p: { id: string; name: string } | null) => void; placeholder?: string }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const q = useFinanceProviderOptions(useDebounced(text));
  if (value) {
    return <span className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-muted/30 px-4 text-sm font-medium">{value.name}<button type="button" aria-label="Clear provider" onClick={() => onChange(null)}><X className="h-4 w-4 text-muted-foreground" /></button></span>;
  }
  return (
    <div className="relative">
      <Input value={text} onChange={(e) => { setText(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder} aria-label="Filter by provider" className="h-12 w-[200px] rounded-xl text-sm" />
      {open && (
        <ul className="absolute z-30 mt-1 max-h-64 w-72 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg">
          {q.isLoading && <li className="px-3 py-2 text-sm text-muted-foreground">Searching…</li>}
          {q.data?.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No providers found</li>}
          {q.data?.map((p) => (
            <li key={p.id}><button type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent" onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onChange({ id: p.id, name: p.businessName ?? p.name }); setText(""); setOpen(false); }}>
              <span className="block font-medium">{p.businessName ?? p.name}</span><span className="block text-xs text-muted-foreground">{p.email}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function DateRange({ from, to, onFrom, onTo, what = "Date" }: { from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void; what?: string }) {
  return (
    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Input type="date" value={from} max={to || undefined} onChange={(e) => onFrom(e.target.value)} aria-label={`${what} from`} className="h-12 w-[150px] rounded-xl text-sm" />
      <span>to</span>
      <Input type="date" value={to} min={from || undefined} onChange={(e) => onTo(e.target.value)} aria-label={`${what} to`} className="h-12 w-[150px] rounded-xl text-sm" />
    </div>
  );
}

export function Pager({ meta, page, onPage }: { meta?: PagedMeta; page: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, meta?.totalPages ?? 1);
  return (
    <div className="flex flex-col items-center justify-between gap-2 border-t border-border/60 px-5 py-4 text-sm text-muted-foreground sm:flex-row">
      <span>{!meta || meta.total === 0 ? "0 results" : `Showing ${(meta.page - 1) * meta.limit + 1}–${Math.min(meta.page * meta.limit, meta.total)} of ${meta.total}`}</span>
      <div className="flex items-center gap-1.5">
        <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
        <span className="px-2 font-medium text-foreground">{page} / {pages}</span>
        <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

/** Loading / error / no-access / empty states for a list card. Renders children when there are rows. */
export function ListState({ q, rows, noun, children }: {
  q: { isLoading: boolean; isError: boolean; error: unknown; refetch: () => unknown }; rows: number; noun: string; children: React.ReactNode;
}) {
  if (q.isLoading) return <div className="flex items-center justify-center gap-3 py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" />Loading {noun}…</div>;
  if (q.isError) {
    const forbidden = isForbidden(q.error);
    return (
      <div className="space-y-4 p-6">
        <EmptyState icon={forbidden ? Lock : Ban} title={forbidden ? "No access" : `Could not load ${noun}`} description={loadMessage(q.error)} />
        {!forbidden && <div className="flex justify-center"><Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div>}
      </div>
    );
  }
  return (
    <>
      {children}
      {rows === 0 && <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground"><Inbox className="h-8 w-8" /><p className="text-sm">No {noun} found</p></div>}
    </>
  );
}

/** Note / reference dialog used for approve, reject and mark-as-paid. */
export function NoteDialog({ title, description, fieldLabel, placeholder, confirmLabel, destructive, required, minLength = 3, maxLength = 500, single, pending, error, onCancel, onConfirm, children }: {
  title: string; description?: string; fieldLabel: string; placeholder?: string; confirmLabel: string; destructive?: boolean; required?: boolean;
  minLength?: number; maxLength?: number; single?: boolean; pending?: boolean; error?: string | null; onCancel: () => void; onConfirm: (note: string | undefined) => void; children?: React.ReactNode;
}) {
  const [note, setNote] = useState("");
  const submit = () => {
    const v = note.trim();
    if (required && v.length < minLength) return toast.error(`${fieldLabel} is required (at least ${minLength} characters)`);
    if (v.length > maxLength) return toast.error(`${fieldLabel} must be at most ${maxLength} characters`);
    onConfirm(v || undefined);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onCancel()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-xl">
        <DialogHeader><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</DialogHeader>
        {children}
        <div className="space-y-2">
          <label htmlFor="note-field" className="text-sm font-semibold">{fieldLabel} {!required && <span className="font-normal text-muted-foreground">(optional)</span>}</label>
          {single
            ? <Input id="note-field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={maxLength} placeholder={placeholder} className="h-12 rounded-xl" />
            : <Textarea id="note-field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={maxLength} rows={4} placeholder={placeholder} />}
        </div>
        {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" className="h-11 rounded-xl" disabled={pending} onClick={onCancel}>Cancel</Button>
          <Button variant={destructive ? "destructive" : "default"} className="h-11 gap-2 rounded-xl px-6" disabled={pending} onClick={submit}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
