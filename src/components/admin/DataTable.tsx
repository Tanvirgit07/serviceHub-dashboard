"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  /** value used for sorting (and default render) */
  value?: (row: T) => string | number;
  sortable?: boolean;
  className?: string;
  align?: "left" | "right" | "center";
}

export interface FilterDef<T> {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  /** return the value to compare with the chosen option */
  get: (row: T) => string;
}

export function DataTable<T extends { id: string }>({
  rows, columns, searchPlaceholder = "Search…", searchText, filters = [], pageSize = 8, rowHref, onRowClick, toolbar, empty = "No results found", selectable,
  onSelectionChange,
}: {
  rows: T[]; columns: Column<T>[]; searchPlaceholder?: string; searchText?: (row: T) => string; filters?: FilterDef<T>[];
  pageSize?: number; rowHref?: (row: T) => string; onRowClick?: (row: T) => void; toolbar?: React.ReactNode; empty?: string;
  selectable?: boolean; onSelectionChange?: (ids: string[]) => void;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<string[]>([]);

  const filtered = useMemo(() => {
    let out = rows;
    const needle = q.trim().toLowerCase();
    if (needle) out = out.filter((r) => (searchText ? searchText(r) : JSON.stringify(r)).toLowerCase().includes(needle));
    for (const def of filters) { const v = f[def.key]; if (v && v !== "all") out = out.filter((r) => def.get(r) === v); }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.value) {
        const g = col.value;
        out = [...out].sort((a, b) => { const x = g(a), y = g(b); const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y)); return sort.dir === "asc" ? r : -r; });
      }
    }
    return out;
  }, [rows, q, f, sort, filters, columns, searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * pageSize, cur * pageSize);

  const toggleSort = (c: Column<T>) => {
    if (!c.sortable) return;
    setSort((s) => (s?.key === c.key ? (s.dir === "asc" ? { key: c.key, dir: "desc" } : null) : { key: c.key, dir: "asc" }));
  };
  const setSelection = (ids: string[]) => { setSel(ids); onSelectionChange?.(ids); };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border/70 p-4 lg:flex-row lg:items-center">
        <div className="relative w-full lg:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={searchPlaceholder} className="h-9 pl-9 text-xs" />
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {filters.map((def) => (
            <select key={def.key} value={f[def.key] ?? "all"} onChange={(e) => { setF((s) => ({ ...s, [def.key]: e.target.value })); setPage(1); }}
              aria-label={def.label} className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring/40">
              <option value="all">{def.label}: All</option>
              {def.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
          <div className="ml-auto flex items-center gap-2">{toolbar}</div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-border/70 bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              {selectable && <th className="w-10 px-4 py-3"><input type="checkbox" aria-label="Select all" className="accent-primary" checked={slice.length > 0 && slice.every((r) => sel.includes(r.id))}
                onChange={(e) => setSelection(e.target.checked ? Array.from(new Set([...sel, ...slice.map((r) => r.id)])) : sel.filter((id) => !slice.some((r) => r.id === id)))} /></th>}
              {columns.map((c) => (
                <th key={c.key} className={cn("px-4 py-3 font-semibold", c.align === "right" && "text-right", c.align === "center" && "text-center", c.sortable && "cursor-pointer select-none hover:text-foreground", c.className)} onClick={() => toggleSort(c)}>
                  <span className="inline-flex items-center gap-1">{c.header}{sort?.key === c.key && (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => {
              const href = rowHref?.(r);
              const clickable = !!href || !!onRowClick;
              return (
                <tr key={r.id} onClick={() => { if (href) router.push(href); else onRowClick?.(r); }}
                  className={cn("border-b border-border/50 last:border-0 transition-colors", clickable && "cursor-pointer hover:bg-accent/50")}>
                  {selectable && <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Select row" className="accent-primary" checked={sel.includes(r.id)} onChange={(e) => setSelection(e.target.checked ? [...sel, r.id] : sel.filter((id) => id !== r.id))} /></td>}
                  {columns.map((c) => (
                    <td key={c.key} className={cn("px-4 py-3 align-middle", c.align === "right" && "text-right", c.align === "center" && "text-center", c.className)}>
                      {c.render ? c.render(r) : c.value ? String(c.value(r)) : null}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {slice.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground"><Inbox className="h-8 w-8" /><p className="text-sm">{empty}</p></div>
        )}
      </div>

      <div className="flex flex-col items-center justify-between gap-2 border-t border-border/70 px-4 py-3 text-xs text-muted-foreground sm:flex-row">
        <span>{filtered.length === 0 ? "0 results" : `Showing ${(cur - 1) * pageSize + 1}–${Math.min(cur * pageSize, filtered.length)} of ${filtered.length}`}{selectable && sel.length > 0 && ` · ${sel.length} selected`}</span>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon-sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="px-2 font-medium text-foreground">{cur} / {pages}</span>
          <Button variant="outline" size="icon-sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  );
}
