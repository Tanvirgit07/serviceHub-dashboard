"use client";

import React from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/** Standard page wrapper used by every admin page. */
export function AdminPage({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("w-full space-y-6 p-6", className)}>{children}</div>;
}

export function PageHeader({ title, description, actions, back }: {
  title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string };
}) {
  return (
    <div className="space-y-2">
      {back && (
        <Link href={back.href} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronRight className="h-3.5 w-3.5 rotate-180" />{back.label}
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

const TONES = {
  blue: "bg-primary/10 text-primary",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
} as const;

export function StatCard({ label, value, delta, hint, icon: Icon, tone = "blue" }: {
  label: string; value: React.ReactNode; delta?: number; hint?: string; icon: React.ElementType; tone?: keyof typeof TONES;
}) {
  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 truncate text-3xl font-extrabold tracking-tight">{value}</p>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs">
            {delta !== undefined && (
              <span className={cn("inline-flex items-center font-semibold", delta >= 0 ? "text-emerald-600" : "text-rose-600")}>
                {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}{Math.abs(delta)}%
              </span>
            )}
            {hint && <span className="text-muted-foreground">{hint}</span>}
          </div>
        </div>
        <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", TONES[tone])}><Icon className="h-6 w-6" /></div>
      </div>
    </div>
  );
}

export function Panel({ title, description, action, children, className, bodyClassName }: {
  title?: string; description?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-border/60 bg-muted/30 px-6 py-4">
          <div><h3 className="text-base font-bold tracking-tight">{title}</h3>{description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}</div>
          {action}
        </div>
      )}
      <div className={cn("p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

/** key/value rows for detail pages */
export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((i) => (
        <div key={i.label}><dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{i.label}</dt><dd className="mt-1 text-sm font-medium">{i.value ?? "—"}</dd></div>
      ))}
    </dl>
  );
}

export function EmptyState({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Icon className="h-6 w-6" /></div>
      <p className="mt-4 text-base font-bold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

/** Generic status → badge mapping. Unknown statuses fall back to muted. */
const STATUS_TONE: Record<string, BadgeVariant> = {
  ACTIVE: "success", APPROVED: "success", VERIFIED: "success", COMPLETED: "success", PAID: "success", RESOLVED: "success", PUBLISHED: "success", SUCCESS: "success", REFUNDED: "info", PROCESSED: "success",
  PENDING: "warning", IN_REVIEW: "warning", OPEN: "warning", PROCESSING: "warning", PENDING_APPROVAL: "warning", UNDER_REVIEW: "warning", TRIALING: "warning",
  CONFIRMED: "info", IN_PROGRESS: "info", ESCALATED: "purple", SCHEDULED: "info", FLAGGED: "warning",
  SUSPENDED: "danger", REJECTED: "danger", CANCELLED: "danger", FAILED: "danger", BLOCKED: "danger", EXPIRED: "danger", HIDDEN: "danger", NO_SHOW: "danger",
  INACTIVE: "muted", CLOSED: "muted", DRAFT: "muted",
};

export function StatusBadge({ status, label }: { status?: string | null; label?: string }) {
  const raw = typeof status === "string" && status.trim() ? status : "UNKNOWN";
  const key = raw.toUpperCase().replace(/[\s-]+/g, "_");
  const text = label ?? raw.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  return <Badge variant={STATUS_TONE[key] ?? "muted"}><span className="h-1.5 w-1.5 rounded-full bg-current" />{text}</Badge>;
}

export function PersonCell({ name, sub, avatar }: { name: string; sub?: string; avatar?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="h-10 w-10">
        {avatar && <AvatarImage src={avatar} alt={name} />}
        <AvatarFallback className="bg-primary/10 text-[11px] font-bold text-primary">{name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0"><p className="truncate text-sm font-semibold">{name}</p>{sub && <p className="truncate text-xs text-muted-foreground">{sub}</p>}</div>
    </div>
  );
}

import { formatMoney } from "@/lib/currency";

export const money = (n: number) => formatMoney(n, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
