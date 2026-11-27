import { api } from "@/lib/apiClient";

export type Range = "7d" | "30d" | "90d" | "12m";
export const RANGE_ITEMS: { value: Range; label: string }[] = [{ value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }, { value: "90d", label: "90 days" }, { value: "12m", label: "12 months" }];
export interface Overview {
  range: Range; label: string; currency: string; timezone: string; unit: "day" | "week" | "month";
  kpis: {
    orders: number; ordersDelta: number; gmv: number | null; gmvDelta: number | null; revenue: number | null; revenueDelta: number | null; aov: number | null;
    newCustomers: number; newCustomersDelta: number; newProviders: number; newProvidersDelta: number; activeProviders: number; completionRate: number; cancelled: number; rating: number; ratingCount: number;
  };
  totals: { customers: number; providers: number; verifiedBusinesses: number; publishedServices: number };
  trend: { key: string; label: string; orders: number; gmv: number | null; revenue: number | null; newCustomers: number }[];
  topProviders: { id: string; name: string; orders: number; gmv: number }[];
  topCategories: { id: string | null; name: string; orders: number; gmv?: number }[];
  needsAttention: { key: string; label: string; count: number; href: string; urgent?: number; urgentLabel?: string }[];
}
export type ReportType = "revenue" | "orders" | "providers" | "categories" | "funnel";
export const REPORT_TABS: { value: ReportType; label: string; desc: string }[] = [
  { value: "revenue", label: "Revenue", desc: "Gross bookings, commission, subscriptions and refunds by period" },
  { value: "orders", label: "Orders", desc: "Orders placed, completed and cancelled by period" },
  { value: "providers", label: "Providers", desc: "Orders, bookings value and rating per provider" },
  { value: "categories", label: "Categories", desc: "Where the bookings come from" },
  { value: "funnel", label: "Funnel", desc: "From service views to reviews" },
];
export interface Report {
  type: ReportType; title: string; range: Range; label: string; currency: string; generatedAt: string;
  columns: { key: string; label: string; type: "text" | "number" | "money" | "percent" }[]; rows: Record<string, string | number>[]; summary: Record<string, string | number>;
}

export const analyticsApi = {
  overview: (range: Range) => api.get<Overview>("/admin/overview", { range }),
  report: (type: ReportType, range: Range) => api.get<Report>(`/admin/reports/${type}`, { range }),
  reportCsv: (type: ReportType, range: Range) => api.text(`/admin/reports/${type}`, { range, format: "csv" }),
};
