import { api, type ApiResult } from "@/lib/apiClient";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "PARTIALLY_REFUNDED" | "REFUNDED";
export type PaymentMethod = "CARD" | "BKASH" | "NAGAD" | "CASH";
export type RefundStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "PROCESSED";
export type PayoutStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "PROCESSING" | "PAID";
export type LedgerKind = "PAYMENT" | "EARNING_RELEASE" | "CASH_SETTLEMENT" | "REFUND" | "PAYOUT";
export type LedgerAccount = "GATEWAY_CLEARING" | "PLATFORM_REVENUE" | "TAX_PAYABLE" | "PROVIDER_PENDING" | "PROVIDER_PAYABLE" | "PAYOUTS";
export type PaymentSort = "newest" | "oldest" | "amount_desc" | "amount_asc";

/** The list endpoints return more in `meta` than the shared ApiResult type declares. */
export type PagedMeta<X = object> = NonNullable<ApiResult<unknown>["meta"]> & X;
export type Paged<T, X = object> = { data: T[]; meta?: PagedMeta<X> };
const paged = <T, X = object>(r: ApiResult<T[]>) => r as unknown as Paged<T, X>;

export interface ApiLedger {
  id: string; transactionId: string; kind: LedgerKind; account: LedgerAccount; direction: "DEBIT" | "CREDIT"; amount: number; currency: string; description: string;
  paymentId: string | null; orderId: string | null; refundId: string | null; payoutId: string | null; providerId: string | null; createdAt: string;
}
export interface ApiRefund {
  id: string; number: string; paymentId: string; orderId: string; amount: number; reason: string; status: RefundStatus;
  requestedByRole: "CUSTOMER" | "PROVIDER" | "ADMIN" | "SYSTEM"; decidedAt: string | null; decisionNote: string | null; processedAt: string | null; createdAt: string;
}
export interface ApiAdminRefund extends ApiRefund {
  originalAmount: number; failureReason: string | null; gatewayRef: string | null;
  requestedBy: { id: string; role: string; name: string }; decidedBy: { id: string; name: string } | null;
  payment: { id: string; number: string; method: PaymentMethod; status: PaymentStatus; refundedAmount: number };
  order: { id: string; number: string; status: string }; customer: { id: string; name: string; email: string }; provider: { id: string; name: string };
}
export interface ApiAdminPayment {
  id: string; number: string; receiptNo: string | null; status: PaymentStatus; method: PaymentMethod; amount: number; currency: string; refundedAmount: number; refundable: number;
  gateway: string; gatewayRef: string | null; failureReason: string | null; paidAt: string | null; failedAt: string | null; createdAt: string;
  order: { id: string; number: string; status: string; scheduledAt: string | null; slot: string | null };
  service: { id: string; title: string }; provider: { id: string; name: string };
  customer: { id: string; name: string; email: string }; gatewayFee: number;
  breakdown: { commissionRate: number; commission: number; platformFee: number; tax: number; providerEarning: number } | null; earningReleasedAt: string | null;
}
export interface ApiPaymentEvent { eventId: string; type: string; outcome: string; note: string | null; occurredAt: string; receivedAt: string }
export interface ApiAdminPaymentDetail extends ApiAdminPayment { refunds: ApiRefund[]; events: ApiPaymentEvent[]; ledger: ApiLedger[] }
export interface ApiPayoutMethod { id: string; type: "BANK" | "BKASH" | "NAGAD"; label: string; last4: string; masked: string; isDefault: boolean; createdAt: string }
export interface ApiAdminPayout {
  id: string; number: string; amount: number; currency: string; status: PayoutStatus; method: ApiPayoutMethod; reference: string | null;
  requestedAt: string; decidedAt: string | null; decisionNote: string | null; processedAt: string | null;
  provider: { id: string; name: string; email: string; stripeConnected?: boolean }; decidedBy: { id: string; name: string } | null;
  providerBalance?: { available: number; pending: number; reserved: number; ledger: number };
}
export interface ApiCommissionRule {
  id: string; rate: number; reason: string; active: boolean; startsAt: string | null; endsAt: string | null; scope: "provider_category" | "provider" | "category";
  provider: { id: string; name: string } | null; category: { id: string; name: string } | null; createdAt: string; updatedAt: string;
}
export interface ApiCommissionReport {
  currency: string; settings: { defaultRate: number; platformFee: number }; totals: { revenue: number; orders: number; averageRate: number };
  byCategory: { id: string; name: string; revenue: number; orders: number }[]; byProvider: { id: string; name: string; revenue: number; orders: number }[]; monthly: { month: string; revenue: number }[];
}
export interface ApiLedgerIntegrity {
  balanced: boolean; totalDebits: number; totalCredits: number; difference: number; entries: number;
  unbalancedTransactions: { transactionId: string; difference: number }[]; accounts: { account: LedgerAccount; debits: number; credits: number; balance: number }[];
}
export interface ApiProviderOption { id: string; name: string; businessName: string | null; email: string }

export interface PaymentsFilter { search?: string; status?: string; method?: string; from?: string; to?: string; providerId?: string; sort?: PaymentSort }
export interface PageQuery { page: number; limit: number }
export interface RefundsFilter { search?: string; status?: string; from?: string; to?: string; providerId?: string; sort?: string }
export interface PayoutsFilter { search?: string; status?: string; from?: string; to?: string; providerId?: string; sort?: string }
export interface CommissionsFilter { search?: string; providerId?: string; categoryId?: string; active?: string }
export interface LedgerFilter { account?: string; kind?: string; direction?: string; from?: string; to?: string; sort?: string }
export interface RuleInput { providerId?: string; categoryId?: string; rate: number; reason?: string; startsAt?: string | null; endsAt?: string | null; active?: boolean }

export const paymentsApi = {
  list: (q: PaymentsFilter & PageQuery) => api.list<ApiAdminPayment>("/admin/payments", { ...q }).then((r) => paged<ApiAdminPayment, { counts?: Partial<Record<PaymentStatus, number>>; totals?: { collected: number; refunded: number } }>(r)),
  get: (id: string) => api.get<ApiAdminPaymentDetail>(`/admin/payments/${id}`),
  /** CSV is produced by the backend (same filters as the list). */
  exportCsv: (q: PaymentsFilter) => api.text("/admin/payments/export", { ...q }),
};

export const refundsApi = {
  list: (q: RefundsFilter & PageQuery) => api.list<ApiAdminRefund>("/admin/refunds", { ...q }).then((r) => paged<ApiAdminRefund, { counts?: Partial<Record<RefundStatus, number>>; totals?: { requested: number; processed: number } }>(r)),
  get: (id: string) => api.get<ApiAdminRefund>(`/admin/refunds/${id}`),
  approve: (id: string, note?: string, amount?: number) =>
    api.post<ApiAdminRefund>(`/admin/refunds/${id}/approve`, { ...(note ? { note } : {}), ...(amount !== undefined ? { amount } : {}) }),
  reject: (id: string, note: string) => api.post<ApiAdminRefund>(`/admin/refunds/${id}/reject`, { note }),
};

export const payoutsApi = {
  list: (q: PayoutsFilter & PageQuery) => api.list<ApiAdminPayout>("/admin/payouts", { ...q }).then((r) => paged<ApiAdminPayout, { counts?: Partial<Record<PayoutStatus, number>>; totals?: { open: number; paid: number } }>(r)),
  get: (id: string) => api.get<ApiAdminPayout>(`/admin/payouts/${id}`),
  approve: (id: string, note?: string) => api.post<ApiAdminPayout>(`/admin/payouts/${id}/approve`, note ? { note } : {}),
  reject: (id: string, note: string) => api.post<ApiAdminPayout>(`/admin/payouts/${id}/reject`, { note }),
  markPaid: (id: string, reference: string) => api.post<ApiAdminPayout>(`/admin/payouts/${id}/mark-paid`, { reference }),
  autoPay: (id: string) => api.post<ApiAdminPayout>(`/admin/payouts/${id}/auto-pay`, {}),
  autoPayBatch: () => api.post<{ total: number; paidCount: number; failedCount: number }>("/admin/payouts/auto-pay-batch", {}),
};

export const commissionsApi = {
  list: (q: CommissionsFilter & PageQuery) => api.list<ApiCommissionRule>("/admin/commissions", { ...q }).then((r) => paged<ApiCommissionRule, { defaultRate?: number }>(r)),
  create: (d: RuleInput) => api.post<ApiCommissionRule>("/admin/commissions", d),
  update: (id: string, d: Partial<Omit<RuleInput, "providerId" | "categoryId">>) => api.patch<ApiCommissionRule>(`/admin/commissions/${id}`, d),
  remove: (id: string) => api.delete(`/admin/commissions/${id}`),
  report: (q: { from?: string; to?: string }) => api.get<ApiCommissionReport>("/admin/commissions/report", { ...q }),
};

export const ledgerApi = {
  list: (q: LedgerFilter & PageQuery) => api.list<ApiLedger>("/admin/ledger", { ...q }).then((r) => paged<ApiLedger>(r)),
  integrity: () => api.get<ApiLedgerIntegrity>("/admin/ledger/integrity"),
};

export const optionsApi = {
  providers: (search: string) => api.list<ApiProviderOption>("/admin/providers", { search: search || undefined, page: 1, limit: 20 }).then((r) => r.data),
};
