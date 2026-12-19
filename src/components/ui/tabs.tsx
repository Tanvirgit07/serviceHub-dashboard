"use client";
import { cn } from "@/lib/utils";

export interface TabItem { value: string; label: string; count?: number }

/** Simple controlled pill tabs. */
export function Tabs({ items, value, onChange, className }: { items: TabItem[]; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <div className={cn("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-md border border-border/80 bg-muted/60 p-1", className)} role="tablist">
      {items.map((t) => (
        <button
          key={t.value} role="tab" aria-selected={value === t.value} type="button" onClick={() => onChange(t.value)}
          className={cn("inline-flex items-center gap-2 whitespace-nowrap rounded-sm px-4 py-2 text-sm font-semibold transition-colors",
            value === t.value ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn("rounded px-1.5 py-0.5 text-[11px] leading-none tabular-nums", value === t.value ? "bg-primary/10 text-primary" : "bg-background text-muted-foreground")}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
