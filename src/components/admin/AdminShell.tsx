"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Bell, CheckCheck, ChevronDown, ChevronLeft, ExternalLink, FileCheck2, LogOut, Menu, PanelLeft, Scale,
  Search, Settings, ShieldCheck, Store, UserRound, Wallet, X, CornerDownLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NAV, isActivePath, pageTitleFor } from "./nav";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/backend";
import RealtimeProvider from "@/features/notifications/RealtimeProvider";
import NotificationBellLive from "./NotificationBellLive";
import SupportMessagesBellLive from "./SupportMessagesBellLive";
import { useAdminTickets } from "@/features/support/hooks";
import { isTicketSeen, readSeenTickets } from "@/features/support/seenTickets";

/* -------------------------------------------------------------------------- */
/* Sidebar state (collapse + mobile drawer), shared with the header            */
/* -------------------------------------------------------------------------- */

interface SidebarCtx { collapsed: boolean; toggleCollapse: () => void; mobileOpen: boolean; setMobileOpen: (v: boolean) => void }
const Ctx = createContext<SidebarCtx>({ collapsed: false, toggleCollapse: () => {}, mobileOpen: false, setMobileOpen: () => {} });
const useSidebar = () => useContext(Ctx);
const STORAGE_KEY = "servicehub_admin_sidebar_collapsed";

function initials(name?: string | null) {
  return (name || "A").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

/* -------------------------------------------------------------------------- */
/* Sidebar                                                                     */
/* -------------------------------------------------------------------------- */

function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname() || "/";
  const supportQ = useAdminTickets({ page: 1, status: "OPEN", limit: 12 });
  const [seenTickets, setSeenTickets] = useState<Record<string, string>>({});
  useEffect(() => {
    const sync = () => setSeenTickets(readSeenTickets());
    sync();
    window.addEventListener("sh:ticket-seen", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("sh:ticket-seen", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const awaitingSupport = (supportQ.data?.data ?? []).filter((t) => t.awaitingStaff && !isTicketSeen(seenTickets, t.id, t.lastMessageAt)).length;
  // every group with sub-pages starts expanded; the user can still collapse any of them
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(NAV.filter((g) => g.children).map((g) => [g.title, true])));

  useEffect(() => {
    const next: Record<string, boolean> = {};
    NAV.forEach((g) => { if (g.children?.some((c) => isActivePath(pathname, c.href))) next[g.title] = true; });
    setOpen((o) => ({ ...o, ...next }));
  }, [pathname]);

  return (
    <nav className="flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden px-3 py-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {NAV.map((g) => {
        const Icon = g.icon;
        const groupActive = g.href ? isActivePath(pathname, g.href) : !!g.children?.some((c) => isActivePath(pathname, c.href));
        const target = g.href ?? g.children?.[0]?.href ?? "/";

        /* single link, or a group in collapsed mode: icon button */
        if (g.href || collapsed) {
          return (
            <Link key={g.title} href={target} onClick={onNavigate} title={collapsed ? g.title : undefined}
              className={cn("group relative flex items-center rounded-sm text-sm font-medium transition-colors",
                collapsed ? "mx-auto h-10 w-10 justify-center" : "h-10 gap-3 px-3",
                groupActive ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{g.title}</span>}
            </Link>
          );
        }

        const expanded = !!open[g.title];
        return (
          <div key={g.title}>
            <button type="button" onClick={() => setOpen((o) => ({ ...o, [g.title]: !expanded }))}
              className={cn("flex h-10 w-full items-center gap-3 rounded-sm px-3 text-sm font-medium transition-colors",
                groupActive ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <Icon className="h-4 w-4 shrink-0" /><span className="flex-1 truncate text-left">{g.title}</span>
              <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
            </button>
            {expanded && (
              <div className="ml-[22px] mt-1.5 space-y-1 border-l border-border pl-3">
                {g.children?.map((c) => {
                  const active = isActivePath(pathname, c.href);
                  return (
                    <Link key={c.href} href={c.href} onClick={onNavigate}
                      className={cn("flex h-9 items-center justify-between rounded-sm px-3 text-sm transition-colors", active ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                      <span className="truncate">{c.title}</span>
                      {c.href === "/support" && awaitingSupport > 0 && (
                        <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none", active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary")}>
                          {awaitingSupport}
                        </span>
                      )}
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

function Brand({ collapsed, onToggle, onNavigate }: { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  return (
    <div className={cn("flex h-16 shrink-0 items-center border-b border-border/60 transition-all duration-300", collapsed ? "justify-center px-2" : "justify-between px-4")}>
      {collapsed ? (
        onToggle ? (
          <button type="button" onClick={onToggle} title="Expand sidebar" className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground shadow-sm transition-opacity hover:opacity-90">S</button>
        ) : (
          <Link href="/" onClick={onNavigate} title="ServiceHub Admin" className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground shadow-sm">S</Link>
        )
      ) : (
        <div className="flex flex-col gap-0.5 overflow-hidden" onClick={onNavigate}>
          <Link href="/" aria-label="ServiceHub admin — home">
            <Image src="/logo.png" alt="ServiceHub" width={123} height={34} priority style={{ height: 34, width: "auto" }} />
          </Link>
          <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Admin console <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
        </div>
      )}
      {!collapsed && onToggle && (
        <Button variant="ghost" size="icon" onClick={onToggle} title="Collapse sidebar" className="hidden h-8 w-8 text-muted-foreground hover:text-foreground lg:flex"><ChevronLeft className="h-4 w-4" /></Button>
      )}
    </div>
  );
}

function SidebarFooter({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { data: session } = useSession();
  const name = session?.user?.name || "Admin";
  const role = session?.user?.role?.replace("_", " ") || "Admin";

  return (
    <div className="shrink-0 border-t border-border/60 p-3">
      {collapsed ? (
        <div className="flex flex-col items-center gap-2">
          <Link href="/settings" onClick={onNavigate} title={name}>
            <Avatar className="h-9 w-9 border border-border transition-colors hover:border-primary"><AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{initials(name)}</AvatarFallback></Avatar>
          </Link>
          <Button variant="ghost" size="icon" title="Sign out" onClick={() => signOut({ callbackUrl: "/signin" })} className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><LogOut className="h-4 w-4" /></Button>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-muted/30 p-2.5">
          <Link href="/settings" onClick={onNavigate} className="group flex min-w-0 flex-1 items-center gap-2.5">
            <Avatar className="h-9 w-9 shrink-0 border border-border transition-colors group-hover:border-primary"><AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{initials(name)}</AvatarFallback></Avatar>
            <div className="min-w-0 text-left">
              <p className="truncate text-sm font-semibold transition-colors group-hover:text-primary">{name}</p>
              <p className="flex items-center gap-1 truncate text-xs capitalize text-muted-foreground"><ShieldCheck className="h-3 w-3 shrink-0 text-primary" />{role.toLowerCase()}</p>
            </div>
          </Link>
          <Button variant="ghost" size="icon" title="Sign out" onClick={() => signOut({ callbackUrl: "/signin" })} className="ml-1 h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><LogOut className="h-4 w-4" /></Button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Header                                                                      */
/* -------------------------------------------------------------------------- */

const INITIAL_NOTIFS = [
  { id: "n1", t: "New provider verification request", s: "Glow Beauty Studio", time: "5 min ago", href: "/verifications", icon: FileCheck2, read: false },
  { id: "n2", t: "Dispute opened on ORD-10482", s: "Customer reported late arrival", time: "1 hr ago", href: "/disputes", icon: Scale, read: false },
  { id: "n3", t: "Payout request $1,240.00", s: "VoltMaster Electricians", time: "3 hrs ago", href: "/payouts", icon: Wallet, read: false },
  { id: "n4", t: "Service pending approval", s: "Office Deep Cleaning", time: "5 hrs ago", href: "/moderation", icon: Store, read: true },
];

const SEARCH_INDEX = NAV.flatMap((g) => (g.href ? [{ title: g.title, href: g.href, group: "Page" }] : (g.children ?? []).map((c) => ({ title: c.title, href: c.href, group: g.title }))));

function Header() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { data: session } = useSession();
  const sb = useSidebar();
  const name = session?.user?.name || "Admin";

  const [menu, setMenu] = useState<null | "notif" | "profile">(null);
  const [notifs, setNotifs] = useState(INITIAL_NOTIFS);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMenu(null); setSearchOpen(false); setQuery(""); }, [pathname]);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(null);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const unread = notifs.filter((n) => !n.read).length;
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? SEARCH_INDEX.filter((i) => i.title.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)).slice(0, 6) : [];
  }, [query]);

  const toggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) sb.setMobileOpen(true);
    else sb.toggleCollapse();
  };

  const go = (href: string) => { router.push(href); };
  const menuItem = "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors hover:bg-muted";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-3 border-b border-border/60 bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" onClick={toggleSidebar} title="Toggle sidebar" className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <PanelLeft className="hidden h-4 w-4 lg:block" /><Menu className="block h-5 w-5 lg:hidden" />
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base">{pageTitleFor(pathname)}</h1>
          <p className="hidden truncate text-xs text-muted-foreground sm:block">Welcome back, {name.split(" ")[0]}</p>
        </div>
      </div>

      {/* Quick navigation search */}
      <div ref={searchRef} className="relative mx-4 hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
          onFocus={() => setSearchOpen(true)}
          onKeyDown={(e) => { if (e.key === "Enter" && results[0]) go(results[0].href); if (e.key === "Escape") setSearchOpen(false); }}
          placeholder="Jump to a page…  e.g. payouts, disputes"
          aria-label="Quick navigation"
          className="h-10 w-full rounded-xl border border-border/70 bg-muted/40 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/80 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/15"
        />
        {searchOpen && query.trim() && (
          <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-border bg-popover p-1.5 shadow-xl">
            {results.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">No pages match “{query}”.</p>
            ) : results.map((r, i) => (
              <button key={r.href} type="button" onClick={() => go(r.href)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted">
                <span><span className="block text-sm font-semibold">{r.title}</span><span className="block text-xs text-muted-foreground">{r.group}</span></span>
                {i === 0 && <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />}
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={menuRef} className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Button asChild variant="outline" size="sm" className="hidden h-9 gap-1.5 rounded-xl border-border/80 text-xs sm:inline-flex">
          <a href={process.env.NEXT_PUBLIC_SITE_URL || "https://service-hub-frontend-mu.vercel.app"} target="_blank" rel="noopener noreferrer">Website <ExternalLink className="h-3 w-3 text-muted-foreground" /></a>
        </Button>

        {/* Support Messages & Notifications */}
        <SupportMessagesBellLive />
        {USE_BACKEND_NOTIFICATIONS ? (
          <NotificationBellLive open={menu === "notif"} onToggle={() => setMenu(menu === "notif" ? null : "notif")} onClose={() => setMenu(null)} />
        ) : (
        <div className="relative">
          <Button variant="ghost" size="icon" onClick={() => setMenu(menu === "notif" ? null : "notif")} title="Notifications" className="relative h-9 w-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-primary" /></span>
            )}
          </Button>
          {menu === "notif" && (
            <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-border bg-popover p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150">
              <div className="mb-2 flex items-center justify-between border-b border-border/60 px-1 pb-2.5">
                <div className="flex items-center gap-2"><h3 className="text-sm font-bold">Notifications</h3>{unread > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">{unread} new</span>}</div>
                {unread > 0 && <button type="button" onClick={() => setNotifs((p) => p.map((n) => ({ ...n, read: true })))} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>}
              </div>
              <div className="max-h-80 space-y-1 overflow-y-auto">
                {notifs.map((n) => {
                  const Icon = n.icon;
                  return (
                    <Link key={n.id} href={n.href} onClick={() => setMenu(null)} className={cn("flex items-start gap-3 rounded-xl p-2.5 transition-colors", n.read ? "hover:bg-muted/40" : "bg-muted/30 hover:bg-muted/60")}>
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1"><span className={cn("block text-sm", !n.read && "font-semibold")}>{n.t}</span><span className="block text-xs text-muted-foreground">{n.s} · {n.time}</span></span>
                      {!n.read && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        )}

        {/* Profile */}
        <div className="relative">
          <button type="button" onClick={() => setMenu(menu === "profile" ? null : "profile")} className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-muted/60 focus:outline-none">
            <Avatar className="h-8 w-8 border border-border"><AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{initials(name)}</AvatarFallback></Avatar>
            <div className="hidden flex-col text-left xl:flex"><span className="max-w-[120px] truncate text-sm font-semibold">{name}</span><span className="text-xs capitalize text-muted-foreground">{(session?.user?.role || "admin").replace("_", " ").toLowerCase()}</span></div>
            <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground xl:block" />
          </button>
          {menu === "profile" && (
            <div className="absolute right-0 top-12 z-50 w-64 rounded-md border border-border bg-popover p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
              <div className="mb-1 border-b border-border/60 px-3 py-2.5"><p className="truncate text-sm font-bold">{name}</p><p className="truncate text-xs text-muted-foreground">{session?.user?.email}</p></div>
              <Link href="/settings" onClick={() => setMenu(null)} className={menuItem}><UserRound className="h-4 w-4 text-muted-foreground" />Account & settings</Link>
              <Link href="/roles" onClick={() => setMenu(null)} className={menuItem}><Settings className="h-4 w-4 text-muted-foreground" />Staff & permissions</Link>
              <div className="mt-1 border-t border-border/60 pt-1">
                <button type="button" onClick={() => signOut({ callbackUrl: "/signin" })} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"><LogOut className="h-4 w-4" />Sign out</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { try { setCollapsed(localStorage.getItem(STORAGE_KEY) === "true"); } catch { /* ignore */ } }, []);
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => { const n = !c; try { localStorage.setItem(STORAGE_KEY, String(n)); } catch { /* ignore */ } return n; });
  }, []);

  return (
    <Ctx.Provider value={{ collapsed, toggleCollapse, mobileOpen, setMobileOpen }}>
      <RealtimeProvider>
      <div className="flex min-h-screen bg-muted/20 text-foreground">
        <aside className={cn("sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-border/60 bg-sidebar transition-all duration-300 ease-in-out lg:flex", collapsed ? "w-[72px]" : "w-64")}>
          <Brand collapsed={collapsed} onToggle={toggleCollapse} />
          <SidebarNav collapsed={collapsed} />
          <SidebarFooter collapsed={collapsed} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="flex w-64 flex-col gap-0 p-0 lg:hidden [&>button]:hidden">
            <SheetTitle className="sr-only">Admin navigation</SheetTitle>
            <div className="relative flex h-full flex-col">
              <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} title="Close menu" className="absolute right-3 top-3 z-10 h-8 w-8 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></Button>
              <Brand collapsed={false} onNavigate={() => setMobileOpen(false)} />
              <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
              <SidebarFooter collapsed={false} onNavigate={() => setMobileOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <Header />
          <main className="flex-1">{children}</main>
        </div>
      </div>
      </RealtimeProvider>
    </Ctx.Provider>
  );
}
