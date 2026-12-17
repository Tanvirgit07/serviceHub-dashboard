"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSession, useSession } from "next-auth/react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { BACKEND_URL } from "@/lib/backend";

const SOCKET_URL = BACKEND_URL.replace(/\/api\/v1\/?$/, "");

export function AdminRealtimeProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const { status } = useSession();

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    let socket: Socket | null = null;

    (async () => {
      const session = await getSession();
      const token = (session as { accessToken?: string } | null)?.accessToken;
      if (cancelled || !token) return;

      socket = io(SOCKET_URL, {
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionDelay: 2000,
      });

      socket.on("notification", (n: { title?: string; body?: string }) => {
        if (n?.title) toast(n.title, { description: n.body || undefined });
        qc.invalidateQueries({ queryKey: ["admin", "notifications"] });
      });

      socket.on("order:updated", () => {
        qc.invalidateQueries({ queryKey: ["admin", "orders"] });
        qc.invalidateQueries({ queryKey: ["admin", "bookings"] });
        qc.invalidateQueries({ queryKey: ["admin", "overview"] });
      });

      socket.on("service_request:created", () => {
        qc.invalidateQueries({ queryKey: ["admin", "service-requests"] });
      });

      socket.on("service_request:accepted", () => {
        qc.invalidateQueries({ queryKey: ["admin", "service-requests"] });
        qc.invalidateQueries({ queryKey: ["admin", "orders"] });
      });

      socket.on("dispute:updated", () => {
        qc.invalidateQueries({ queryKey: ["admin", "disputes"] });
        qc.invalidateQueries({ queryKey: ["admin", "overview"] });
      });
    })();

    return () => {
      cancelled = true;
      socket?.disconnect();
    };
  }, [qc, status]);

  return <>{children}</>;
}
