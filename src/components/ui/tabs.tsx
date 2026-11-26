"use client";
import { cn } from "@/lib/utils";

export interface TabItem { value: string; label: string; count?: number }

/** Simple controlled pill tabs. */
export function Tabs({ items, value, onChange, className }: { items: TabItem[]; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <div className={cn("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-muted p-1", className)} role="tablist">
      {items.map((t) => (
        <button
          key={t.value} role="tab" aria-selected={value === t.value} type="button" onClick={() => onChange(t.value)}
          className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
            value === t.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] leading-none", value === t.value ? "bg-primary/10 text-primary" : "bg-background text-muted-foreground")}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
