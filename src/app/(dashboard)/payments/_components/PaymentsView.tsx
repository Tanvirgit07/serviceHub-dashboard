"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Download, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, DetailList, Panel, PageHeader, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { AreaTrend, Donut } from "@/components/admin/charts";
import { PAYMENTS, customerName, providerName, type Payment, type PaymentStatus } from "@/data/financeData";
import { downloadCsv } from "@/data/a3Rng";
import { getCustomer, getProvider } from "@/data/adminData";
import { USE_BACKEND_PAYMENTS } from "@/lib/backend";
import PaymentsLive from "./PaymentsLive";

function PaymentsDummy() {
  const [rows, setRows] = useState<Payment[]>(PAYMENTS);
  const [open, setOpen] = useState<Payment | null>(null);
  const [refunding, setRefunding] = useState<Payment | null>(null);

  const paid = rows.filter((r) => r.status === "PAID");
  const volume = paid.reduce((s, r) => s + r.amount, 0);
  const failed = rows.filter((r) => r.status === "FAILED").length;
  const pending = rows.filter((r) => r.status === "PENDING").length;
  const rate = Math.round((paid.length / Math.max(1, rows.filter((r) => r.status !== "PENDING").length)) * 100);

  const trend = useMemo(() => {
    const m = new Map<string, number>();
    [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach((r) => { if (r.status === "PAID") { const k = r.createdAt.slice(5, 10); m.set(k, (m.get(k) ?? 0) + r.amount); } });
    return Array.from(m, ([label, volume]) => ({ label, volume: Math.round(volume) })).slice(-14);
  }, [rows]);
  const byMethod = useMemo(() => ["Card", "bKash", "Nagad", "Cash"].map((name) => ({ name, value: rows.filter((r) => r.method === name).length })), [rows]);

  const set = (id: string, status: PaymentStatus, msg: string) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
    setOpen((o) => (o && o.id === id ? { ...o, status } : o));
    toast.success(msg);
  };

  const columns: Column<Payment>[] = [
    { key: "id", header: "Payment", sortable: true, value: (r) => r.id, render: (r) => <div><p className="font-semibold">{r.id}</p><p className="text-xs text-muted-foreground">{r.reference}</p></div> },
    { key: "order", header: "Order", render: (r) => <Link href={`/orders/${r.orderId}`} onClick={(e) => e.stopPropagation()} className="font-medium text-primary hover:underline">{r.orderNumber}</Link> },
    { key: "customer", header: "Customer", render: (r) => <PersonCell name={customerName(r.customerId)} avatar={getCustomer(r.customerId)?.avatar} /> },
    { key: "provider", header: "Provider", render: (r) => <span className="text-sm">{providerName(r.providerId)}</span> },
    { key: "method", header: "Method", sortable: true, value: (r) => r.method },
    { key: "amount", header: "Amount", align: "right", sortable: true, value: (r) => r.amount, render: (r) => <span className="font-semibold">{money(r.amount)}</span> },
    { key: "fee", header: "Gateway fee", align: "right", value: (r) => r.fee, render: (r) => <span className="text-muted-foreground">{money(r.fee)}</span> },
    { key: "status", header: "Status", sortable: true, value: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    { key: "date", header: "Date", sortable: true, value: (r) => r.createdAt, render: (r) => <span className="text-sm text-muted-foreground">{shortDate(r.createdAt)}</span> },
  ];

  const exportCsv = () => {
    downloadCsv("payments.csv", [["Payment", "Order", "Customer", "Provider", "Method", "Amount", "Fee", "Status", "Date"], ...rows.map((r) => [r.id, r.orderNumber, customerName(r.customerId), providerName(r.providerId), r.method, r.amount, r.fee, r.status, r.createdAt])]);
    toast.success("Payments exported");
  };

  const timeline = (p: Payment) => [
    { t: "Payment initiated", d: p.createdAt, done: true },
    { t: p.status === "FAILED" ? "Gateway declined the payment" : "Authorised by gateway", d: p.createdAt, done: p.status !== "PENDING" },
    { t: p.status === "REFUNDED" ? "Refunded to customer" : "Settled to platform balance", d: p.createdAt, done: p.status === "PAID" || p.status === "REFUNDED" },
  ];

  return (
    <AdminPage>
      <PageHeader title="Payments" description="Every transaction on the platform — track status, fees and gateway references." actions={<Button variant="outline" className="h-11 rounded-md" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total volume (paid)" value={money(volume)} delta={9.4} hint="vs last month" icon={Wallet} />
        <StatCard label="Success rate" value={`${rate}%`} icon={CheckCircle2} tone="emerald" hint="of settled payments" />
        <StatCard label="Failed" value={failed} icon={AlertTriangle} tone="rose" hint="need attention" />
        <StatCard label="Pending" value={pending} icon={Clock} tone="amber" hint="awaiting payment" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Paid volume" description="Daily paid amount" className="lg:col-span-2"><AreaTrend data={trend} series={[{ key: "volume", label: "Volume" }]} money height={240} /></Panel>
        <Panel title="Payment methods" description="Share of transactions"><Donut data={byMethod} /></Panel>
      </div>

      <DataTable rows={rows} columns={columns} pageSize={10} searchPlaceholder="Search payment, order, reference…" onRowClick={setOpen}
        searchText={(r) => `${r.id} ${r.orderNumber} ${r.reference} ${customerName(r.customerId)} ${providerName(r.providerId)}`}
        filters={[
          { key: "method", label: "Method", get: (r) => r.method, options: ["Card", "bKash", "Nagad", "Cash"].map((m) => ({ value: m, label: m })) },
          { key: "status", label: "Status", get: (r) => r.status, options: ["PAID", "PENDING", "FAILED", "REFUNDED"].map((s) => ({ value: s, label: s[0] + s.slice(1).toLowerCase() })) },
        ]} />

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-lg rounded-md p-0 overflow-hidden gap-0">
          {open && (
            <>
              <DialogHeader className="border-b border-border/60 bg-muted/30 px-6 py-5"><DialogTitle className="flex items-center gap-3 text-xl font-bold">{open.id}<StatusBadge status={open.status} /></DialogTitle><DialogDescription>Reference {open.reference}</DialogDescription></DialogHeader>
              <div className="space-y-6 px-6 py-6">
              <DetailList items={[
                { label: "Order", value: <Link href={`/orders/${open.orderId}`} className="text-primary hover:underline">{open.orderNumber}</Link> },
                { label: "Amount", value: money(open.amount) }, { label: "Gateway fee", value: money(open.fee) }, { label: "Method", value: open.method },
                { label: "Customer", value: customerName(open.customerId) }, { label: "Provider", value: getProvider(open.providerId)?.name },
              ]} />
              <ol className="space-y-3 border-l border-border pl-4">
                {timeline(open).map((s) => (
                  <li key={s.t} className="relative"><span className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${s.done ? "bg-primary" : "bg-border"}`} /><p className={`text-sm font-semibold ${s.done ? "" : "text-muted-foreground"}`}>{s.t}</p>{s.done && <p className="text-xs text-muted-foreground">{shortDate(s.d)}</p>}</li>
                ))}
              </ol>
              </div>
              <DialogFooter className="gap-2 border-t border-border/60 bg-muted/30 px-6 py-4 sm:justify-between">
                <div className="flex gap-2">
                  {open.status === "FAILED" && <Button className="h-10 rounded-md" onClick={() => set(open.id, "PENDING", "Payment retry queued")}>Retry payment</Button>}
                  {open.status === "PENDING" && <Button className="h-10 rounded-md" onClick={() => set(open.id, "PAID", "Marked as paid")}>Mark as paid</Button>}
                  {open.status === "PAID" && <Button variant="destructive" className="h-10 rounded-md" onClick={() => setRefunding(open)}>Refund</Button>}
                </div>
                <Button variant="outline" className="h-10 rounded-md" onClick={() => setOpen(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!refunding} onOpenChange={(o) => !o && setRefunding(null)} title="Refund this payment?" description={refunding ? `${money(refunding.amount)} will be returned to ${customerName(refunding.customerId)}.` : undefined}
        withReason destructive confirmLabel="Refund" onConfirm={() => { if (refunding) set(refunding.id, "REFUNDED", "Payment refunded"); setRefunding(null); }} />
    </AdminPage>
  );
}

export default function PaymentsView() {
  return USE_BACKEND_PAYMENTS ? <PaymentsLive /> : <PaymentsDummy />;
}
