"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Bell, ChevronDown, LogOut, Menu, Search, UserRound, Wrench, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { NAV, isActivePath, pageTitleFor } from "./nav";

function initials(name?: string | null) {
  return (name || "A").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const next: Record<string, boolean> = {};
    NAV.forEach((g) => { if (g.children?.some((c) => isActivePath(pathname, c.href))) next[g.title] = true; });
    setOpen((o) => ({ ...o, ...next }));
  }, [pathname]);


  
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      {NAV.map((g) => {
        const Icon = g.icon;
        if (g.href) {
          const active = isActivePath(pathname, g.href);
          return (
            <Link key={g.title} href={g.href} onClick={onNavigate}
              className={cn("flex h-9 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors",
                active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-accent hover:text-foreground")}>
              <Icon className="h-4 w-4 shrink-0" /><span className="truncate">{g.title}</span>
            </Link>
          );
        }
        const expanded = !!open[g.title];
        const groupActive = g.children?.some((c) => isActivePath(pathname, c.href));
        return (
          <div key={g.title}>
            <button type="button" onClick={() => setOpen((o) => ({ ...o, [g.title]: !expanded }))}
              className={cn("flex h-9 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors", groupActive ? "text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}>
              <Icon className="h-4 w-4 shrink-0" /><span className="flex-1 truncate text-left">{g.title}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} />
            </button>
            {expanded && (
              <div className="ml-[22px] mt-0.5 space-y-0.5 border-l border-border pl-3">
                {g.children?.map((c) => {
                  const active = isActivePath(pathname, c.href);
                  return (
                    <Link key={c.href} href={c.href} onClick={onNavigate}
                      className={cn("flex h-8 items-center rounded-lg px-3 text-xs font-medium transition-colors", active ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground")}>
                      {c.title}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-border px-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"><Wrench className="h-5 w-5" /></div>
      <div className="leading-tight">
        <p className="text-base font-bold tracking-tight">Service<span className="text-primary">Hub</span></p>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Admin console</p>
      </div>
    </div>
  );
}

const NOTIFS = [
  { t: "New provider verification request", s: "Glow Beauty Studio · 5 min ago", href: "/verifications" },
  { t: "Dispute opened on ORD-10482", s: "Customer reported late arrival · 1 hr ago", href: "/disputes" },
  { t: "Payout request $1,240.00", s: "VoltMaster Electricians · 3 hrs ago", href: "/payouts" },
  { t: "Service pending approval", s: "Office Deep Cleaning · 5 hrs ago", href: "/moderation" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const { data: session } = useSession();
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState<null | "notif" | "profile">(null);
  const ref = useRef<HTMLDivElement>(null);
  const name = session?.user?.name || "Admin";

  useEffect(() => { setDrawer(false); setMenu(null); }, [pathname]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMenu(null); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
        <Brand /><SidebarNav />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-[280px] flex-col bg-sidebar shadow-xl">
            <button className="absolute right-3 top-4 text-muted-foreground" onClick={() => setDrawer(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
            <Brand /><SidebarNav onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 hover:bg-accent lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <h2 className="hidden truncate text-sm font-semibold sm:block">{pageTitleFor(pathname)}</h2>

          <div className="relative ml-auto hidden w-full max-w-xs md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input placeholder="Search users, orders, services…" className="h-9 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-xs outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40" />
          </div>

          <div ref={ref} className="relative ml-auto flex items-center gap-1.5 md:ml-0">
            <button className="relative rounded-xl p-2 hover:bg-accent" onClick={() => setMenu(menu === "notif" ? null : "notif")} aria-label="Notifications">
              <Bell className="h-[18px] w-[18px]" /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
            </button>
            {menu === "notif" && (
              <div className="absolute right-0 top-12 w-80 overflow-hidden rounded-2xl border border-border bg-popover shadow-xl">
                <p className="border-b border-border px-4 py-3 text-xs font-bold">Notifications</p>
                {NOTIFS.map((n) => (
                  <Link key={n.t} href={n.href} className="block border-b border-border/60 px-4 py-3 last:border-0 hover:bg-accent">
                    <p className="text-xs font-semibold">{n.t}</p><p className="text-[11px] text-muted-foreground">{n.s}</p>
                  </Link>
                ))}
              </div>
            )}
            <button className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2.5 hover:bg-accent" onClick={() => setMenu(menu === "profile" ? null : "profile")}>
              <Avatar className="h-7 w-7"><AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">{initials(name)}</AvatarFallback></Avatar>
              <span className="hidden text-xs font-semibold sm:block">{name.split(" ")[0]}</span><ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
            {menu === "profile" && (
              <div className="absolute right-0 top-12 w-60 overflow-hidden rounded-2xl border border-border bg-popover shadow-xl">
                <div className="border-b border-border px-4 py-3"><p className="text-sm font-semibold">{name}</p><p className="truncate text-[11px] text-muted-foreground">{session?.user?.email}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-primary">{session?.user?.role?.replace("_", " ")}</p></div>
                <Link href="/settings" className="flex items-center gap-2 px-4 py-2.5 text-xs hover:bg-accent"><UserRound className="h-4 w-4" />Account & settings</Link>
                <button onClick={() => signOut({ callbackUrl: "/signin" })} className="flex w-full items-center gap-2 px-4 py-2.5 text-xs text-destructive hover:bg-accent"><LogOut className="h-4 w-4" />Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
