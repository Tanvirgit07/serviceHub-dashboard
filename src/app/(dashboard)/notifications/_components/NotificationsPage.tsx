"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2, Megaphone, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPage, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { Pager, card } from "../../_finance/parts";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/backend";
import { useBroadcasts, useNotificationMutations, useNotifications, useSendBroadcast } from "@/features/notifications/hooks";
import type { Audience } from "@/features/notifications/api";
import { timeAgo } from "@/features/notifications/meta";
import { cn } from "@/lib/utils";

const AUDIENCES: { value: Audience; label: string }[] = [
  { value: "ALL", label: "Customers & providers" }, { value: "CUSTOMERS", label: "Customers only" }, { value: "PROVIDERS", label: "Providers only" }, { value: "ADMINS", label: "Admin team" },
];

function Inbox() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const list = useNotifications({ page, limit: 10, unread: onlyUnread || undefined });
  const { read, readAll, remove } = useNotificationMutations();
  const items = list.data?.items ?? [];
  const unread = list.data?.meta.unread ?? 0;
  return (
    <div className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 p-4 sm:p-5">
        <div className="flex gap-1.5 rounded-md bg-muted p-1">
          {[{ v: false, l: "All" }, { v: true, l: `Unread${unread ? ` (${unread})` : ""}` }].map((t) => (
            <button key={String(t.v)} type="button" onClick={() => { setOnlyUnread(t.v); setPage(1); }} className={cn("rounded-lg px-3 py-1.5 text-xs font-semibold transition-all", onlyUnread === t.v ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>{t.l}</button>))}
        </div>
        <Button variant="outline" size="sm" className="h-10 gap-1.5 rounded-md" disabled={!unread || readAll.isPending} onClick={() => readAll.mutate()}><CheckCheck className="h-4 w-4" />Mark all as read</Button>
      </div>
      {list.isLoading ? (
        <div className="divide-y">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 px-4 py-3.5">
              <div className="mt-1 h-2 w-2 rounded-full bg-muted animate-pulse shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted/60" />
              </div>
              <div className="h-3.5 w-16 animate-pulse rounded bg-muted/60 shrink-0" />
            </div>
          ))}
        </div>
      )
        : list.isError ? <div className="p-8"><EmptyState icon={Bell} title="Could not load notifications" description="Please try again." /><div className="mt-4 flex justify-center"><Button variant="outline" className="rounded-md" onClick={() => list.refetch()}>Try again</Button></div></div>
        : items.length === 0 ? <div className="p-8"><EmptyState icon={Bell} title="No notifications" description="New refund requests, payouts, flagged reviews and verification requests show up here." /></div>
        : <ul className="divide-y divide-border/60">{items.map((n) => (
          <li key={n.id} className={cn("group flex items-start gap-3 p-4 hover:bg-muted/40", !n.read && "bg-primary/[0.04]")}>
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { if (!n.read) read.mutate(n.id); if (n.href) router.push(n.href); }}>
              <span className="flex items-center gap-2"><span className="text-sm font-semibold">{n.title}</span>{!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
              {n.body && <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span>}
              <span className="mt-1 block text-[11px] text-muted-foreground">{n.type.toLowerCase()} · {timeAgo(n.createdAt)}</span>
            </button>
            <Button variant="ghost" size="icon" aria-label="Delete notification" className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100" disabled={remove.isPending} onClick={() => remove.mutate(n.id)}><X className="h-4 w-4" /></Button>
          </li>))}</ul>}
      <Pager meta={list.data?.meta} page={page} onPage={setPage} />
    </div>
  );
}

function Announcements() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [href, setHref] = useState("");
  const [audience, setAudience] = useState<Audience>("ALL");
  const [email, setEmail] = useState(false);
  const [page, setPage] = useState(1);
  const send = useSendBroadcast();
  const history = useBroadcasts(page);

  const submit = () => {
    if (title.trim().length < 3) return toast.error("Give the announcement a title (at least 3 characters)");
    if (body.trim().length < 3) return toast.error("Write the message (at least 3 characters)");
    if (href.trim() && !href.trim().startsWith("/")) return toast.error("The link must be a path such as /services");
    if (!window.confirm(`Send this to ${AUDIENCES.find((a) => a.value === audience)?.label.toLowerCase()}? This cannot be recalled.`)) return;
    send.mutate({ title: title.trim(), body: body.trim(), href: href.trim() || undefined, audience, channels: email ? ["in_app", "email"] : ["in_app"] }, { onSuccess: () => { setTitle(""); setBody(""); setHref(""); setEmail(false); } });
  };

  return (
    <div className="space-y-6">
      <Panel title="Send an announcement" description="Appears in everyone's bell instantly. E-mail only goes to people who have e-mail switched on.">
        <div className="space-y-3">
          <Select value={audience} onValueChange={(v) => setAudience(v as Audience)}><SelectTrigger aria-label="Audience" className="h-11 w-full rounded-md"><SelectValue /></SelectTrigger><SelectContent>{AUDIENCES.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent></Select>
          <Input value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Title" className="h-11 w-full rounded-md" />
          <Textarea value={body} maxLength={500} onChange={(e) => setBody(e.target.value)} placeholder="Message (plain text, up to 500 characters)" aria-label="Message" rows={4} className="w-full rounded-md" />
          <Input value={href} maxLength={200} onChange={(e) => setHref(e.target.value)} placeholder="Optional link, e.g. /services" aria-label="Link" className="h-11 w-full rounded-md" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} />Also send by e-mail</label>
          <Button className="h-11 w-full gap-2 rounded-md" disabled={send.isPending} onClick={submit}>{send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Megaphone className="h-4 w-4" />}Send announcement</Button>
        </div>
      </Panel>
      <Panel title="Sent announcements">
        {history.isError ? <p className="text-sm text-muted-foreground">History needs the Settings permission.</p>
          : history.isLoading ? (
            <div className="space-y-3 py-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 rounded-lg border p-3">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-muted/60" />
                  </div>
                  <div className="h-5 w-16 animate-pulse rounded bg-muted/60" />
                </div>
              ))}
            </div>
          )
          : (history.data?.items.length ?? 0) === 0 ? <p className="text-sm text-muted-foreground">Nothing sent yet.</p>
          : <><ul className="space-y-3">{history.data!.items.map((b) => (
            <li key={b.id} className="rounded-md border border-border/70 p-3"><p className="text-sm font-semibold">{b.title}</p><p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{b.body}</p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">{b.audience.toLowerCase()} · {b.recipientCount} recipients · {b.channels.join(" + ")} · {timeAgo(b.createdAt)}</p></li>))}</ul>
            <Pager meta={history.data?.meta} page={page} onPage={setPage} /></>}
      </Panel>
    </div>
  );
}

export default function NotificationsPage() {
  if (!USE_BACKEND_NOTIFICATIONS) {
    return <AdminPage><PageHeader title="Notifications" description="Turn on NEXT_PUBLIC_ADMIN_BACKEND_NOTIFICATIONS to use live notifications and announcements." /></AdminPage>;
  }
  return (
    <AdminPage>
      <PageHeader title="Notifications" description="Your inbox, and announcements to customers and providers." />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]"><div className="min-w-0"><Inbox /></div><Announcements /></div>
    </AdminPage>
  );
}
