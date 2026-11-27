import { api, type ApiResult } from "@/lib/apiClient";

export type TicketStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "CLOSED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type DisputeStatus = "OPEN" | "UNDER_REVIEW" | "ESCALATED" | "RESOLVED";
export type DisputeReason = "LATE_ARRIVAL" | "POOR_QUALITY" | "NO_SHOW" | "OVERCHARGE" | "DAMAGE" | "OTHER";
export type Resolution = "REFUND" | "PARTIAL_REFUND" | "DISMISS";
export interface Meta { page: number; limit: number; total: number; totalPages: number; counts?: Record<string, number> }

export interface Attachment { url: string; name: string }
export interface AdminTicket {
  id: string; number: string; subject: string; category: string; status: TicketStatus; priority: Priority;
  requester: { id: string; name: string; email: string; role: string; avatarUrl: string | null }; requesterRole: "CUSTOMER" | "PROVIDER";
  assignee: { id: string; name: string } | null; order: { id: string; number: string } | null;
  messageCount: number; createdAt: string; updatedAt: string; lastMessageAt: string; slaDueAt: string; firstResponseAt: string | null; firstResponseMins: number | null;
  awaitingStaff: boolean; overdue: boolean; csat: number | null;
}
export interface TicketMessage { id: string; authorId: string | null; authorRole: "CUSTOMER" | "PROVIDER" | "ADMIN"; authorName: string; body: string; isInternal: boolean; attachments: Attachment[]; createdAt: string }
export interface AdminTicketDetail extends AdminTicket { orderDetails: { id: string; number: string; status: string; total: number; service: string } | null; messages: TicketMessage[] }
export interface TicketFilter { status?: string; priority?: string; category?: string; requesterRole?: string; assignee?: string; search?: string; overdue?: boolean; sort?: string }
export interface CannedReply { id: string; label: string; body: string }

export interface AdminDispute {
  id: string; number: string; status: DisputeStatus; reason: DisputeReason; reasonLabel: string; description: string; amount: number; priority: Priority; raisedByRole: string;
  order: { id: string; number: string; status: string; total: number; service: string }; orderPaymentStatus: string;
  customer: { id: string; name: string; email: string }; provider: { id: string; name: string; email: string };
  assignee: { id: string; name: string } | null; slaDueAt: string; overdue: boolean; refundId: string | null;
  resolution: Resolution | null; resolutionAmount: number | null; resolutionNote: string | null; resolvedAt: string | null; createdAt: string; updatedAt: string;
}
export interface DisputeMessage { id: string; authorId: string | null; authorRole: "CUSTOMER" | "PROVIDER" | "ADMIN"; authorName: string; body: string; toRole: "CUSTOMER" | "PROVIDER" | null; isInternal: boolean; createdAt: string }
export interface AdminDisputeDetail extends AdminDispute {
  messages: DisputeMessage[]; evidence: { id: string; uploaderRole: string; url: string; fileName: string; mimeType: string | null; size: number; createdAt: string }[];
  timeline: { id: string; label: string; actorName: string; createdAt: string }[]; refund: { id: string; number: string; status: string; amount: number } | null;
}
export interface DisputeFilter { status?: string; priority?: string; reason?: string; assignee?: string; search?: string; overdue?: boolean; sort?: string }
export interface PageQuery { page: number; limit: number }

export const supportAdminApi = {
  tickets: (q: TicketFilter & PageQuery) => api.list<AdminTicket>("/admin/tickets", { ...q }) as Promise<ApiResult<AdminTicket[]> & { meta: Meta }>,
  ticket: (id: string) => api.get<AdminTicketDetail>(`/admin/tickets/${encodeURIComponent(id)}`),
  assignTicket: (id: string, assigneeId: string | null) => api.patch<AdminTicketDetail>(`/admin/tickets/${encodeURIComponent(id)}/assign`, { assigneeId }),
  ticketStatus: (id: string, status: TicketStatus) => api.patch<AdminTicketDetail>(`/admin/tickets/${encodeURIComponent(id)}/status`, { status }),
  ticketPriority: (id: string, priority: Priority) => api.patch<AdminTicketDetail>(`/admin/tickets/${encodeURIComponent(id)}/priority`, { priority }),
  reply: (id: string, d: { body: string; internal?: boolean; status?: "IN_REVIEW" | "RESOLVED" }) => api.post<AdminTicketDetail>(`/admin/tickets/${encodeURIComponent(id)}/reply`, d),
  canned: () => api.get<CannedReply[]>("/admin/canned-replies"),

  disputes: (q: DisputeFilter & PageQuery) => api.list<AdminDispute>("/admin/disputes", { ...q }) as Promise<ApiResult<AdminDispute[]> & { meta: Meta }>,
  dispute: (id: string) => api.get<AdminDisputeDetail>(`/admin/disputes/${encodeURIComponent(id)}`),
  assignDispute: (id: string, assigneeId: string | null) => api.patch<AdminDisputeDetail>(`/admin/disputes/${encodeURIComponent(id)}/assign`, { assigneeId }),
  disputePriority: (id: string, priority: Priority) => api.patch<AdminDisputeDetail>(`/admin/disputes/${encodeURIComponent(id)}/priority`, { priority }),
  disputeMessage: (id: string, d: { body: string; to?: "CUSTOMER" | "PROVIDER"; internal?: boolean }) => api.post<AdminDisputeDetail>(`/admin/disputes/${encodeURIComponent(id)}/messages`, d),
  escalate: (id: string, note: string) => api.post<AdminDisputeDetail>(`/admin/disputes/${encodeURIComponent(id)}/escalate`, { note }),
  resolve: (id: string, d: { resolution: Resolution; amount?: number; note: string }) => api.post<AdminDisputeDetail>(`/admin/disputes/${encodeURIComponent(id)}/resolve`, d),
};
