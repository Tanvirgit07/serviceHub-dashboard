"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, CheckCircle2, Download, Users, UserCheck, UserX, Wallet } from "lucide-react";
import { AdminPage, PageHeader, PersonCell, StatCard, StatusBadge, money, shortDate } from "@/components/admin/ui";
import { DataTable, type Column, type FilterDef } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { CUSTOMERS, type Customer, type UserStatus } from "@/data/adminData";
import { usePatches } from "@/data/adminUsersStore";

export default function CustomersTable() {
  const { patches, patch } = usePatches<{ status: UserStatus | "DELETED" }>("sh_customer_patches_v1");
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState<null | "SUSPENDED" | "ACTIVE">(null);

  const rows = useMemo(
    () => CUSTOMERS.map((c) => ({ ...c, status: (patches[c.id]?.status ?? c.status) as UserStatus | "DELETED" })).filter((c) => c.status !== "DELETED") as Customer[],
    [patches]
  );
  const cities = Array.from(new Set(CUSTOMERS.map((c) => c.city)));

  const columns: Column<Customer>[] = [
    { key: "name", header: "Customer", sortable: true, value: (r) => r.name, render: (r) => <PersonCell name={r.name} sub={r.email} avatar={r.avatar} /> },
    { key: "phone", header: "Phone", render: (r) => <span className="text-muted-foreground">{r.phone}</span>, className: "hidden md:table-cell" },
    { key: "city", header: "City", value: (r) => r.city, sortable: true, className: "hidden lg:table-cell" },
    { key: "orders", header: "Orders", value: (r) => r.orders, sortable: true, align: "right" },
    { key: "spent", header: "Total spent", value: (r) => r.spent, sortable: true, align: "right", render: (r) => <span className="font-semibold">{money(r.spent)}</span> },
    { key: "joined", header: "Joined", value: (r) => r.joinedAt, sortable: true, render: (r) => <span className="text-muted-foreground">{shortDate(r.joinedAt)}</span>, className: "hidden xl:table-cell" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];
  const filters: FilterDef<Customer>[] = [
    { key: "status", label: "Status", get: (r) => r.status, options: [{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }, { value: "SUSPENDED", label: "Suspended" }] },
    { key: "city", label: "City", get: (r) => r.city, options: cities.map((c) => ({ value: c, label: c })) },
  ];

  const exportCsv = () => {
    const csv = ["Name,Email,Phone,City,Orders,Spent,Status", ...rows.map((r) => [r.name, r.email, r.phone, r.city, r.orders, r.spent, r.status].join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "customers.csv"; a.click();
    toast.success("Customers exported");
  };

  const counts = { total: rows.length, active: rows.filter((r) => r.status === "ACTIVE").length, suspended: rows.filter((r) => r.status === "SUSPENDED").length, spent: rows.reduce((s, r) => s + r.spent, 0) };

  return (
    <AdminPage>
      <PageHeader title="Customers" description="Everyone who books services on the platform." actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total customers" value={counts.total} icon={Users} />
        <StatCard label="Active" value={counts.active} icon={UserCheck} tone="emerald" />
        <StatCard label="Suspended" value={counts.suspended} icon={UserX} tone="rose" />
        <StatCard label="Lifetime spend" value={money(counts.spent)} icon={Wallet} tone="violet" />
      </div>
      <DataTable
        rows={rows} columns={columns} filters={filters} selectable onSelectionChange={setSelected} rowHref={(r) => `/customers/${r.id}`}
        searchPlaceholder="Search name, email or phone…" searchText={(r) => `${r.name} ${r.email} ${r.phone} ${r.city}`}
        toolbar={selected.length > 0 && (
          <>
            <Button variant="outline" size="sm" onClick={() => setBulk("ACTIVE")}><CheckCircle2 className="h-4 w-4" />Activate ({selected.length})</Button>
            <Button variant="destructive" size="sm" onClick={() => setBulk("SUSPENDED")}><Ban className="h-4 w-4" />Suspend ({selected.length})</Button>
          </>
        )}
      />
      <ConfirmDialog
        open={bulk !== null} onOpenChange={(o) => !o && setBulk(null)} destructive={bulk === "SUSPENDED"}
        title={bulk === "SUSPENDED" ? `Suspend ${selected.length} customers?` : `Activate ${selected.length} customers?`}
        description={bulk === "SUSPENDED" ? "They will not be able to place new bookings until reactivated." : "They will regain access to bookings."}
        confirmLabel={bulk === "SUSPENDED" ? "Suspend" : "Activate"}
        onConfirm={() => { patch(selected, { status: bulk as UserStatus }); toast.success(`${selected.length} customers updated`); setSelected([]); }}
      />
    </AdminPage>
  );
}
