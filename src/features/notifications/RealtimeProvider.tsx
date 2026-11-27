"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSession, useSession } from "next-auth/react";
import { toast } from "sonner";
import { BACKEND_URL, USE_BACKEND_NOTIFICATIONS } from "@/lib/backend";
import { notifKeys } from "./hooks";
import type { AppNotification, UnreadCounts } from "./api";

async function readStream(token: string, signal: AbortSignal, onFrame: (event: string, data: unknown) => void): Promise<"unauthorized" | "closed"> {
  const res = await fetch(`${BACKEND_URL}/me/stream`, { headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" }, signal });
  if (res.status === 401) return "unauthorized";
  if (!res.ok || !res.body) throw new Error(`stream ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return "closed";
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, i); buf = buf.slice(i + 2);
      let event = "message"; let data = "";
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data) continue;
      try { onFrame(event, JSON.parse(data)); } catch { /* ignore a malformed frame */ }
    }
  }
}

/** One realtime connection for the admin console: toasts new notifications and keeps the bell counter live. Reconnects with back-off. */
export default function RealtimeProvider({ children }: { children?: React.ReactNode }) {
  const qc = useQueryClient();
  const { status } = useSession();

  useEffect(() => {
    if (!USE_BACKEND_NOTIFICATIONS || status !== "authenticated") return;
    const ctrl = new AbortController();
    let stopped = false;
    const onFrame = (event: string, data: unknown) => {
      if (event === "notification") {
        const n = data as AppNotification;
        toast(n.title, { description: n.body || undefined });
        qc.invalidateQueries({ queryKey: [...notifKeys.all, "list"] });
      } else if (event === "unread") {
        const d = data as Partial<UnreadCounts>;
        qc.setQueryData<UnreadCounts>(notifKeys.unread, (old) => ({ notifications: d.notifications ?? old?.notifications ?? 0, messages: d.messages ?? old?.messages ?? 0 }));
        qc.invalidateQueries({ queryKey: [...notifKeys.all, "list"] });
      }
    };
    (async () => {
      let delay = 2000;
      while (!stopped) {
        try {
          // getSession() returns a refreshed access token when the old one expired
          const session = await getSession();
          const token = session?.user?.accessToken;
          if (!token || session?.user?.error) break;
          await readStream(token, ctrl.signal, (e, d) => { delay = 2000; onFrame(e, d); });
        } catch { if (stopped) break; }
        if (stopped) break;
        await new Promise((r) => setTimeout(r, delay));
        delay = Math.min(delay * 2, 30_000);
        qc.invalidateQueries({ queryKey: notifKeys.all });
      }
    })();
    return () => { stopped = true; ctrl.abort(); };
  }, [status, qc]);

  return <>{children}</>;
}
