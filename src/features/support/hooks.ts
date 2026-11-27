"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { USE_BACKEND_SUPPORT } from "@/lib/backend";
import { ApiError } from "@/lib/apiClient";
import { staffApi } from "../staff/api";
import { supportAdminApi, type DisputeFilter, type PageQuery, type Priority, type Resolution, type TicketFilter, type TicketStatus } from "./api";

const on = USE_BACKEND_SUPPORT;
export const supportKeys = { all: ["admin", "support"] as const };
const message = (e: unknown) => (e instanceof ApiError && e.status === 403 ? "No access — your role does not allow this action." : e instanceof Error ? e.message : "Something went wrong");

export const useAdminTickets = (q: TicketFilter & PageQuery) => useQuery({ queryKey: [...supportKeys.all, "tickets", q], queryFn: () => supportAdminApi.tickets(q), enabled: on, placeholderData: keepPreviousData });
export const useAdminTicket = (id: string) => useQuery({ queryKey: [...supportKeys.all, "ticket", id], queryFn: () => supportAdminApi.ticket(id), enabled: on && !!id, refetchInterval: 30_000 });
export const useCannedReplies = () => useQuery({ queryKey: [...supportKeys.all, "canned"], queryFn: supportAdminApi.canned, enabled: on, retry: false, staleTime: 60_000 });
export const useAdminDisputes = (q: DisputeFilter & PageQuery) => useQuery({ queryKey: [...supportKeys.all, "disputes", q], queryFn: () => supportAdminApi.disputes(q), enabled: on, placeholderData: keepPreviousData });
export const useAdminDispute = (id: string) => useQuery({ queryKey: [...supportKeys.all, "dispute", id], queryFn: () => supportAdminApi.dispute(id), enabled: on && !!id, refetchInterval: 30_000 });

/** Admins a ticket can be assigned to. The Staff list needs the Staff permission; without it the person can only assign to themselves. */
export function useAssignableAdmins() {
  const { data: session } = useSession();
  const q = useQuery({ queryKey: [...supportKeys.all, "agents"], queryFn: async () => (await staffApi.listAll()).filter((s) => s.status === "ACTIVE").map((s) => ({ id: s.id, name: s.name })), enabled: on, retry: false, staleTime: 5 * 60_000 });
  const me = session?.user?.id ? [{ id: session.user.id, name: `${session.user.name ?? "Me"} (me)` }] : [];
  return q.data?.length ? q.data : me;
}

function useRefresh() {
  const qc = useQueryClient();
  return () => { qc.invalidateQueries({ queryKey: supportKeys.all }); qc.invalidateQueries({ queryKey: ["admin", "audit"] }); qc.invalidateQueries({ queryKey: ["admin", "payments"] }); qc.invalidateQueries({ queryKey: ["admin", "notif"] }); };
}
function useAct<V, R>(fn: (v: V) => Promise<R>, success: string) {
  const refresh = useRefresh();
  return useMutation({ mutationFn: fn, onSuccess: () => { refresh(); if (success) toast.success(success); }, onError: (e) => { refresh(); toast.error(message(e)); } });
}

export const useTicketActions = () => ({
  assign: useAct((v: { id: string; assigneeId: string | null }) => supportAdminApi.assignTicket(v.id, v.assigneeId), "Assignee updated"),
  status: useAct((v: { id: string; status: TicketStatus }) => supportAdminApi.ticketStatus(v.id, v.status), "Status updated"),
  priority: useAct((v: { id: string; priority: Priority }) => supportAdminApi.ticketPriority(v.id, v.priority), "Priority updated"),
  reply: useAct((v: { id: string; body: string; internal?: boolean; status?: "IN_REVIEW" | "RESOLVED" }) => supportAdminApi.reply(v.id, { body: v.body, internal: v.internal, status: v.status }), ""),
});
export const useDisputeActions = () => ({
  assign: useAct((v: { id: string; assigneeId: string | null }) => supportAdminApi.assignDispute(v.id, v.assigneeId), "Assignee updated"),
  priority: useAct((v: { id: string; priority: Priority }) => supportAdminApi.disputePriority(v.id, v.priority), "Priority updated"),
  message: useAct((v: { id: string; body: string; to?: "CUSTOMER" | "PROVIDER"; internal?: boolean }) => supportAdminApi.disputeMessage(v.id, { body: v.body, to: v.to, internal: v.internal }), ""),
  escalate: useAct((v: { id: string; note: string }) => supportAdminApi.escalate(v.id, v.note), "Dispute escalated"),
  resolve: useAct((v: { id: string; resolution: Resolution; amount?: number; note: string }) => supportAdminApi.resolve(v.id, { resolution: v.resolution, amount: v.amount, note: v.note }), "Dispute resolved"),
});
