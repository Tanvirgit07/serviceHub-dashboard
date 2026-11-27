"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNotificationMutations, useNotifications, useUnread } from "@/features/notifications/hooks";
import { timeAgo } from "@/features/notifications/meta";

/** Header bell backed by the real API. `open` / `onToggle` come from the shell so only one menu is open at a time. */
export default function NotificationBellLive({ open, onToggle, onClose }: { open: boolean; onToggle: () => void; onClose: () => void }) {
  const router = useRouter();
  const counts = useUnread();
  const list = useNotifications({ limit: 6 }, open);
  const { read, readAll } = useNotificationMutations();
  const unread = counts.data?.notifications ?? 0;

  return (
    <div className="relative">
      <Button variant="ghost" size="icon" onClick={onToggle} title="Notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative h-9 w-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">{unread > 9 ? "9+" : unread}</span>}
      </Button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-border bg-popover p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150">
          <div className="mb-2 flex items-center justify-between border-b border-border/60 px-1 pb-2.5">
            <div className="flex items-center gap-2"><h3 className="text-sm font-bold">Notifications</h3>{unread > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">{unread} new</span>}</div>
            {unread > 0 && <button type="button" disabled={readAll.isPending} onClick={() => readAll.mutate()} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>}
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {list.isLoading ? <div className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading…</div>
              : list.isError ? <p className="p-6 text-center text-sm text-muted-foreground">Couldn&apos;t load notifications.</p>
              : (list.data?.items.length ?? 0) === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
              : list.data!.items.map((n) => (
                <button key={n.id} type="button" onClick={() => { onClose(); if (!n.read) read.mutate(n.id); if (n.href) router.push(n.href); }}
                  className={cn("flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors", n.read ? "hover:bg-muted/40" : "bg-muted/30 hover:bg-muted/60")}>
                  <span className="min-w-0 flex-1"><span className={cn("block truncate text-sm", !n.read && "font-semibold")}>{n.title}</span>
                    {n.body && <span className="line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>}
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{timeAgo(n.createdAt)}</span></span>
                  {!n.read && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                </button>))}
          </div>
          <div className="mt-2 border-t border-border/60 pt-2 text-center"><Link href="/notifications" onClick={onClose} className="text-xs font-medium text-muted-foreground hover:text-foreground">View all &amp; announcements →</Link></div>
        </div>
      )}
    </div>
  );
}
