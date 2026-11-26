"use client";

import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** shadcn Select wrapper: `<Pick value onChange options=[{value,label}] />` */
export function Pick({ value, onChange, options, className, label, placeholder }: {
  value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string; label?: string; placeholder?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn("h-12 w-full rounded-xl px-4 text-sm", className)}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

/** Filter pills with counts. */
export function Pills<T extends string>({ items, value, onChange }: { items: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto" role="tablist">
      {items.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
            value === t.value ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
          {t.label}
          {t.count !== undefined && <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", value === t.value ? "bg-primary-foreground/20" : "bg-muted")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Soft card used as the toolbar container. */
export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5 lg:flex-row lg:items-center lg:justify-between", className)}>{children}</div>;
}
