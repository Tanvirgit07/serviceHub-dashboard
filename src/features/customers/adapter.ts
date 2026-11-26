import type { Customer, Order, OrderStatus } from "@/data/adminData";
import type { ApiCustomer, ApiCustomerDetail } from "./api";

/** API row → the shape the existing admin Customers UI was built for. */
export const toCustomer = (c: ApiCustomer): Customer => ({
  id: c.id,
  name: c.name,
  email: c.email,
  phone: c.phone ?? "—",
  avatar: c.avatarUrl ?? "",
  city: c.city ?? "—",
  status: c.status,
  joinedAt: c.createdAt,
  lastActive: c.lastActiveAt ?? c.createdAt,
  orders: c.ordersCount,
  spent: c.totalSpent,
});

/** Order rows on the customer detail page. Real order totals arrive in Phase 6/7, so the service price is shown. */
export type LiveOrder = Order & { serviceTitle: string };

export const toLiveOrders = (d: ApiCustomerDetail): LiveOrder[] =>
  d.recentOrders.map((o) => ({
    id: o.id,
    number: `ORD-${o.id.slice(0, 6).toUpperCase()}`,
    customerId: d.id,
    providerId: "",
    serviceId: o.service.id,
    serviceTitle: o.service.title,
    status: o.status as OrderStatus,
    amount: Number(o.service.price) || 0,
    commission: 0,
    paymentStatus: "PENDING",
    method: "Card",
    createdAt: o.createdAt,
    scheduledAt: o.createdAt,
    slot: "",
    address: "",
    notes: "",
  }));
