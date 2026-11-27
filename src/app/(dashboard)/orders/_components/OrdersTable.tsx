"use client";

import { Download, Percent, ShoppingBag, Wallet, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminPage, PageHeader, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { FilterPills } from "../../_market/parts";
import { useState } from "react";
import { USE_BACKEND_ORDERS } from "@/lib/backend";
import OrdersLive from "./OrdersLive";
import { ORDERS, getCustomer, getProvider, getService, type Order } from "@/data/adminData";

const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

const columns: Column<Order>[] = [
  { key: "number", header: "Order", sortable: true, value: (o) => o.number, render: (o) => <span className="whitespace-nowrap text-sm font-bold text-primary">{o.number}</span> },
  { key: "customer", header: "Customer", render: (o) => { const c = getCustomer(o.customerId); return <PersonCell name={c?.name ?? "—"} avatar={c?.avatar} />; } },
  { key: "provider", header: "Provider", render: (o) => <span className="text-sm font-medium">{getProvider(o.providerId)?.name}</span> },
  { key: "service", header: "Service", render: (o) => <span className="line-clamp-1 max-w-[220px] text-sm">{getService(o.serviceId)?.title}</span> },
  { key: "amount", header: "Amount", sortable: true, value: (o) => o.amount, align: "right", render: (o) => <span className="text-base font-bold">{money(o.amount)}</span> },
  { key: "commission", header: "Commission", sortable: true, value: (o) => o.commission, align: "right", render: (o) => <span className="text-sm text-muted-foreground">{money(o.commission)}</span> },
  { key: "payment", header: "Payment", value: (o) => o.paymentStatus, render: (o) => <StatusBadge status={o.paymentStatus} /> },
  { key: "date", header: "Date", sortable: true, value: (o) => o.createdAt, render: (o) => <span className="whitespace-nowrap text-sm text-muted-foreground">{shortDate(o.createdAt)}</span> },
  { key: "status", header: "Status", sortable: true, value: (o) => o.status, align: "right", render: (o) => <div className="flex justify-end"><StatusBadge status={o.status} /></div> },
];

const filters: FilterDef<Order>[] = [
  { key: "payment", label: "Payment", get: (o) => o.paymentStatus, options: ["PAID", "PENDING", "REFUNDED", "FAILED"].map((s) => ({ value: s, label: label(s) })) },
  { key: "method", label: "Method", get: (o) => o.method, options: ["Card", "bKash", "Nagad", "Cash"].map((s) => ({ value: s, label: s })) },
];

function exportCsv() {
  const head = ["Order", "Customer", "Provider", "Service", "Amount", "Commission", "Payment", "Status", "Method", "Created"];
  const lines = ORDERS.map((o) => [o.number, getCustomer(o.customerId)?.name, getProvider(o.providerId)?.name, getService(o.serviceId)?.title, o.amount, o.commission, o.paymentStatus, o.status, o.method, o.createdAt]
    .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
  const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "servicehub-orders.csv"; a.click(); URL.revokeObjectURL(url);
  toast.success(`Exported ${ORDERS.length} orders`);
}

type Tab = "ALL" | "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

function OrdersDummy() {
  const [tab, setTab] = useState<Tab>("ALL");
  const count = (st: Tab) => (st === "ALL" ? ORDERS.length : ORDERS.filter((o) => o.status === st).length);
  const rows = tab === "ALL" ? ORDERS : ORDERS.filter((o) => o.status === tab);
  const done = ORDERS.filter((o) => o.status === "COMPLETED");
  const gmv = done.reduce((s, o) => s + o.amount, 0);
  const commission = done.reduce((s, o) => s + o.commission, 0);
  const cancelled = ORDERS.filter((o) => o.status === "CANCELLED").length;

  return (
    <AdminPage>
      <PageHeader title="Orders" description="Monitor every order placed on the platform." actions={<Button variant="outline" onClick={exportCsv} className="h-11 gap-2 rounded-xl px-5 font-semibold"><Download className="h-4 w-4" />Export CSV</Button>} />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total orders" value={ORDERS.length} icon={ShoppingBag} hint={`${count("PENDING")} pending`} />
        <StatCard label="Completed GMV" value={money(gmv)} icon={Wallet} tone="emerald" />
        <StatCard label="Commission earned" value={money(commission)} icon={Percent} tone="violet" />
        <StatCard label="Cancelled" value={cancelled} icon={XCircle} tone="rose" hint={`${Math.round((cancelled / ORDERS.length) * 100)}% of orders`} />
      </div>
      <FilterPills<Tab> value={tab} onChange={setTab} items={(["ALL", "PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as Tab[]).map((v) => ({ value: v, label: v === "ALL" ? "All" : label(v), count: count(v) }))} />
      <DataTable key={tab} rows={rows} columns={columns} filters={filters} rowHref={(o) => `/orders/${o.id}`} pageSize={10}
        searchPlaceholder="Search order no., customer, provider…"
        searchText={(o) => `${o.number} ${getCustomer(o.customerId)?.name ?? ""} ${getProvider(o.providerId)?.name ?? ""} ${getService(o.serviceId)?.title ?? ""}`} />
    </AdminPage>
  );
}

export default function OrdersTable() {
  return USE_BACKEND_ORDERS ? <OrdersLive /> : <OrdersDummy />;
}
