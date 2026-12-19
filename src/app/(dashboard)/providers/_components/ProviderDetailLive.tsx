"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Ban,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Eye,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  Wrench,
} from "lucide-react";
import { AdminPage, DetailList, EmptyState, Panel, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ApiProviderDetail } from "@/features/providers/api";
import { toLiveProvider } from "@/features/providers/adapter";
import { useProviderDetail, useSetProviderStatus } from "@/features/providers/hooks";

type LiveService = ApiProviderDetail["services"][number] & { id: string };

/** Provider detail backed by the real API. */
export default function ProviderDetailLive({ id }: { id: string }) {
  const q = useProviderDetail(id);
  const statusMutation = useSetProviderStatus();
  const [dialog, setDialog] = useState<null | "suspend" | "activate">(null);

  if (q.isLoading) {
    return (
      <AdminPage>
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        <div className="overflow-hidden rounded-md border border-border/80 bg-card">
          <div className="h-44 w-full animate-pulse bg-muted sm:h-52" />
          <div className="px-6 pb-6">
            <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="h-24 w-24 shrink-0 animate-pulse rounded-full border-4 border-card bg-muted" />
              <div className="flex-1 space-y-2 pb-1">
                <div className="h-7 w-48 animate-pulse rounded bg-muted" />
                <div className="h-4 w-64 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-11 animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card" />
      </AdminPage>
    );
  }

  if (q.isError || !q.data) {
    return (
      <AdminPage>
        <EmptyState
          icon={Wrench}
          title="Provider not found"
          description={q.error instanceof Error ? q.error.message : undefined}
        />
        <Button asChild variant="outline" className="h-9 rounded-md">
          <Link href="/providers">Back to providers</Link>
        </Button>
      </AdminPage>
    );
  }

  const d = q.data;
  const p = toLiveProvider(d);
  const biz = d.businessProfile;

  const sCols: Column<LiveService>[] = [
    {
      key: "t",
      header: "Service",
      sortable: true,
      value: (r) => r.title,
      render: (r) => <span className="font-semibold text-foreground">{r.title}</span>,
    },
    {
      key: "p",
      header: "Price",
      align: "right",
      value: (r) => Number(r.price),
      sortable: true,
      render: (r) => <span className="font-semibold tabular-nums">{money(Number(r.price))}</span>,
    },
    {
      key: "o",
      header: "Orders",
      align: "right",
      value: (r) => r.ordersCount,
      sortable: true,
      render: (r) => <span className="tabular-nums">{r.ordersCount}</span>,
    },
    {
      key: "c",
      header: "Added",
      sortable: true,
      value: (r) => r.createdAt,
      className: "hidden md:table-cell",
      render: (r) => <span className="whitespace-nowrap text-muted-foreground">{shortDate(r.createdAt)}</span>,
    },
    {
      key: "s",
      header: "Status",
      align: "right",
      render: (r) => (
        <div className="flex justify-end">
          <StatusBadge status={r.availability ? "ACTIVE" : "INACTIVE"} label={r.availability ? "Available" : "Paused"} />
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (r) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <Button
            asChild
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted"
            aria-label={`View ${r.title}`}
          >
            <Link href={`/services/${r.id}`}>
              <Eye className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminPage>
      <Link href="/providers" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" />
        All providers
      </Link>

      <section className="overflow-hidden rounded-md border border-border/80 bg-card">
        <div className="relative flex h-44 items-center justify-center bg-muted/40 px-6 sm:h-52">
          <span className="rounded bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            No cover image
          </span>
        </div>
        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <Avatar className="h-24 w-24 shrink-0 rounded-full border-4 border-card bg-background">
                <AvatarImage src={p.avatar} alt={p.name} className="object-cover" />
                <AvatarFallback className="bg-muted text-2xl font-bold text-foreground">
                  {p.name
                    .split(" ")
                    .map((x) => x[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="pt-1 sm:pt-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{p.name}</h1>
                  <StatusBadge status={p.status} />
                  <Badge variant="muted" className="rounded">
                    Provider
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
                  {p.businessName} · joined {shortDate(p.joinedAt)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 lg:pt-7">
              {p.status === "SUSPENDED" || p.status === "INACTIVE" ? (
                <Button
                  className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold"
                  disabled={statusMutation.isPending}
                  onClick={() => setDialog("activate")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Activate
                </Button>
              ) : (
                <Button
                  variant="destructive"
                  className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold"
                  disabled={statusMutation.isPending}
                  onClick={() => setDialog("suspend")}
                >
                  <Ban className="h-4 w-4" />
                  Suspend
                </Button>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Mail, v: p.email },
              { icon: Phone, v: p.phone },
              { icon: MapPin, v: p.businessAddress },
            ].map((c, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2.5 rounded-md border border-border/70 bg-muted/20 px-3.5 py-2.5 text-sm"
              >
                <c.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{c.v}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Orders received" value={p.jobs} icon={ShoppingBag} tone="violet" />
        <StatCard label="Services listed" value={d.services.length} icon={Wrench} />
        <StatCard
          label="Account status"
          value={p.status.charAt(0) + p.status.slice(1).toLowerCase()}
          icon={CheckCircle2}
          tone={p.status === "ACTIVE" ? "emerald" : "rose"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Business" description="Registered business of this provider">
          {biz ? (
            <div className="flex items-start gap-3.5 rounded-md border border-border/80 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <Building2 className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-foreground sm:text-base">{biz.businessName}</span>
                <span className="block text-xs text-muted-foreground sm:text-sm">{biz.phone}</span>
                <span className="block text-xs text-muted-foreground sm:text-sm">{biz.address}</span>
              </span>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">This provider has not set up a business profile yet.</p>
          )}
        </Panel>
        <Panel className="lg:col-span-2" title="Details">
          <DetailList
            items={[
              { label: "Joined", value: shortDate(p.joinedAt) },
              { label: "Last active", value: shortDate(p.lastActive) },
              { label: "Business phone", value: biz?.phone ?? "—" },
              { label: "Provider ID", value: p.id },
            ]}
          />
        </Panel>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-bold tracking-tight sm:text-lg">Services ({d.services.length})</h3>
        <DataTable
          rows={d.services}
          columns={sCols}
          pageSize={5}
          rowHref={(r) => `/services/${r.id}`}
          searchPlaceholder="Search services…"
          searchText={(r) => r.title}
          empty="No services listed"
        />
      </div>

      <ConfirmDialog
        open={dialog === "suspend"}
        onOpenChange={(o) => !o && setDialog(null)}
        destructive
        withReason
        title="Suspend this provider?"
        description="They are signed out, their account is blocked and they cannot accept new orders."
        confirmLabel="Suspend"
        onConfirm={(reason) => statusMutation.mutate({ id, status: "SUSPENDED", reason })}
      />
      <ConfirmDialog
        open={dialog === "activate"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Reactivate this provider?"
        confirmLabel="Activate"
        onConfirm={() => statusMutation.mutate({ id, status: "ACTIVE" })}
      />
    </AdminPage>
  );
}
