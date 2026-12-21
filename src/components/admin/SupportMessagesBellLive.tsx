"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAdminTickets } from "@/features/support/hooks";
import { isTicketSeen, markTicketSeen, readSeenTickets } from "@/features/support/seenTickets";

/** Admin header message/support box: shows awaiting-staff ticket count & quick jump to support threads. */
export default function SupportMessagesBellLive() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<Record<string, string>>({});
  const ref = useRef<HTMLDivElement>(null);
  const q = useAdminTickets({ page: 1, status: "OPEN", limit: 12 });
  const allOpen = q.data?.data ?? [];
  const items = allOpen.slice(0, 6);

  useEffect(() => {
    const sync = () => setSeen(readSeenTickets());
    sync();
    window.addEventListener("sh:ticket-seen", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("sh:ticket-seen", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const awaiting = allOpen.filter((t) => t.awaitingStaff && !isTicketSeen(seen, t.id, t.lastMessageAt)).length;

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        title="Support messages"
        aria-label={awaiting ? `Support messages, ${awaiting} awaiting reply` : "Support messages"}
        className="relative h-9 w-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <Mail className="h-[18px] w-[18px]" />
        {awaiting > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
            {awaiting > 9 ? "9+" : awaiting}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-md border border-border bg-popover p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150">
          <div className="mb-2 flex items-center justify-between border-b border-border/60 px-1 pb-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold">Support messages</h3>
              {awaiting > 0 && <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{awaiting} awaiting</span>}
            </div>
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {q.isLoading ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-1.5 rounded-lg p-2">
                    <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-muted/60" />
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">No open support messages.</p>
            ) : (
              items.map((t) => {
                const unread = t.awaitingStaff && !isTicketSeen(seen, t.id, t.lastMessageAt);
                return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { markTicketSeen(t.id, t.lastMessageAt); setOpen(false); router.push(`/support/${t.id}`); }}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-lg p-2.5 text-left text-xs transition-colors",
                    unread ? "bg-muted/30 font-medium hover:bg-muted/60" : "text-muted-foreground hover:bg-muted/40"
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-foreground">{t.subject}</span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground">
                      {t.requester.name} · {t.number}
                    </span>
                  </span>
                  {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                </button>
                );
              })
            )}
          </div>
          <div className="mt-2 border-t border-border/60 pt-2 text-center">
            <Link href="/support" onClick={() => setOpen(false)} className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground">
              View all support tickets →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
