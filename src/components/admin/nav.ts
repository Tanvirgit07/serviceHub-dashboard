import {
  LayoutDashboard, Users, Building2, Store, ShoppingBag, CalendarDays, Wallet, Repeat, Scale, Star,
  LifeBuoy, BarChart3, ShieldCheck, ScrollText, Settings, Bell, type LucideIcon,
} from "lucide-react";

export interface NavLeaf { title: string; href: string }
export interface NavGroup { title: string; icon: LucideIcon; href?: string; children?: NavLeaf[] }

export const NAV: NavGroup[] = [
  { title: "Overview", icon: LayoutDashboard, href: "/" },
  { title: "User Management", icon: Users, children: [
    { title: "Customers", href: "/customers" },
    { title: "Providers", href: "/providers" },
    { title: "Admin Users", href: "/staff" },
  ] },
  { title: "Business Management", icon: Building2, children: [
    { title: "All Businesses", href: "/businesses" },
    { title: "Verification Requests", href: "/verifications" },
    { title: "Job Circulars", href: "/jobs" },
  ] },
  { title: "Marketplace", icon: Store, children: [
    { title: "Services", href: "/services" },
    { title: "Categories", href: "/categories" },
    { title: "Service Requests", href: "/service-requests" },
    { title: "Service Moderation", href: "/moderation" },
  ] },
  { title: "Order Management", icon: ShoppingBag, href: "/orders" },
  { title: "Booking Management", icon: CalendarDays, href: "/bookings" },
  { title: "Financial Management", icon: Wallet, children: [
    { title: "Payments", href: "/payments" },
    { title: "Refunds", href: "/refunds" },
    { title: "Commissions", href: "/commissions" },
    { title: "Payouts", href: "/payouts" },
  ] },
  { title: "Subscriptions", icon: Repeat, href: "/subscriptions" },
  { title: "Disputes & Complaints", icon: Scale, href: "/disputes" },
  { title: "Reviews & Moderation", icon: Star, href: "/reviews" },
  { title: "Support Tickets", icon: LifeBuoy, href: "/support" },
  { title: "Notifications", icon: Bell, href: "/notifications" },
  { title: "Analytics & Reports", icon: BarChart3, href: "/reports" },
  { title: "Staff & Permissions", icon: ShieldCheck, href: "/roles" },
  { title: "Audit Logs", icon: ScrollText, href: "/audit-logs" },
  { title: "Platform Settings", icon: Settings, href: "/settings" },
];

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function pageTitleFor(pathname: string): string {
  for (const g of NAV) {
    if (g.href && isActivePath(pathname, g.href)) return g.title;
    const c = g.children?.find((x) => isActivePath(pathname, x.href));
    if (c) return c.title;
  }
  return "Dashboard";
}
