"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, KeyRound, Percent, Save, Wrench } from "lucide-react";
import { AdminPage, PageHeader, Panel } from "@/components/admin/ui";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSession } from "next-auth/react";

const KEY = "sh_admin_settings_v1";
const DEFAULTS = {
  general: { name: "ServiceHub", supportEmail: "support@servicehub.com", currency: "USD", timezone: "Asia/Dhaka", language: "English" },
  commission: { defaultRate: 10, platformFee: 5, minPayout: 50, payoutSchedule: "weekly", taxRate: 0 },
  booking: { cancellationHours: 24, autoCompleteDays: 3, maxAdvanceDays: 30, requireProviderAccept: true, allowReschedule: true },
  payments: { card: true, bkash: true, nagad: true, cash: true },
  notifications: { orderEmail: true, orderSms: false, payoutEmail: true, disputeEmail: true, marketing: false, weeklyReport: true },
  security: { require2fa: true, sessionMinutes: 120, minPasswordLength: 10, requireSymbols: true, lockoutAttempts: 5 },
  maintenance: { enabled: false, message: "We are performing scheduled maintenance and will be back shortly." },
};
type Settings = typeof DEFAULTS;
type Section = keyof Settings;

const selectCls = "h-9 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}{hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}</div>;
}
function ToggleRow({ title, desc, checked, onChange }: { title: string; desc?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-3.5">
      <div><p className="text-sm font-medium">{title}</p>{desc && <p className="text-xs text-muted-foreground">{desc}</p>}</div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}

export default function SettingsTabs() {
  const { data: session } = useSession();
  const [tab, setTab] = useState("general");
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [me, setMe] = useState({ name: "", email: "" });

  useEffect(() => { try { const raw = localStorage.getItem(KEY); if (raw) setS({ ...DEFAULTS, ...JSON.parse(raw) }); } catch { /* ignore */ } }, []);
  useEffect(() => { setMe((m) => ({ name: m.name || session?.user?.name || "", email: m.email || session?.user?.email || "" })); }, [session]);

  const upd = <K extends Section>(sec: K, patch: Partial<Settings[K]>) => setS((p) => ({ ...p, [sec]: { ...p[sec], ...patch } }));
  const save = (label: string) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } toast.success(`${label} saved`); };
  const num = (v: string) => (v === "" ? 0 : Number(v));

  const SaveBar = ({ label }: { label: string }) => <div className="mt-6 flex justify-end border-t border-border/70 pt-4"><Button onClick={() => save(label)}><Save className="h-4 w-4" />Save {label.toLowerCase()}</Button></div>;

  const changePassword = () => {
    if (pw.next.length < s.security.minPasswordLength) return toast.error(`New password must be at least ${s.security.minPasswordLength} characters`);
    if (s.security.requireSymbols && !/[^A-Za-z0-9]/.test(pw.next)) return toast.error("Password must include a symbol");
    if (pw.next !== pw.confirm) return toast.error("Passwords do not match");
    if (!pw.current) return toast.error("Enter your current password");
    setPw({ current: "", next: "", confirm: "" }); toast.success("Password updated");
  };

  const tabs = [
    { value: "general", label: "General" }, { value: "commission", label: "Commission & fees" }, { value: "booking", label: "Booking rules" },
    { value: "payments", label: "Payments" }, { value: "notifications", label: "Notifications" }, { value: "security", label: "Security" },
    { value: "maintenance", label: "Maintenance" }, { value: "account", label: "My account" },
  ];

  return (
    <AdminPage>
      <PageHeader title="Platform settings" description="Configure how ServiceHub behaves for customers, providers and staff." />
      <Tabs items={tabs} value={tab} onChange={setTab} />

      {tab === "general" && (
        <Panel title="General" description="Brand and regional defaults"><div className="grid gap-4 sm:grid-cols-2">
          <Field label="Platform name"><Input value={s.general.name} onChange={(e) => upd("general", { name: e.target.value })} /></Field>
          <Field label="Support email"><Input type="email" value={s.general.supportEmail} onChange={(e) => upd("general", { supportEmail: e.target.value })} /></Field>
          <Field label="Currency"><select className={selectCls} value={s.general.currency} onChange={(e) => upd("general", { currency: e.target.value })}>{["USD", "BDT", "EUR", "GBP"].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Timezone"><select className={selectCls} value={s.general.timezone} onChange={(e) => upd("general", { timezone: e.target.value })}>{["Asia/Dhaka", "UTC", "Asia/Kolkata", "Europe/London"].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Default language"><select className={selectCls} value={s.general.language} onChange={(e) => upd("general", { language: e.target.value })}>{["English", "Bangla"].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Logo" hint="PNG or SVG, up to 1 MB"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Wrench className="h-5 w-5" /></div><Button variant="outline" size="sm" onClick={() => toast.info("Logo upload is a demo placeholder")}>Upload new</Button></div></Field>
        </div><SaveBar label="General settings" /></Panel>
      )}

      {tab === "commission" && (
        <Panel title="Commission & fees" description="Defaults used when a category has no custom rate"><div className="grid gap-4 sm:grid-cols-2">
          <Field label="Default commission (%)" hint="Charged to providers on each completed order"><div className="relative"><Input type="number" min={0} max={50} value={s.commission.defaultRate} onChange={(e) => upd("commission", { defaultRate: num(e.target.value) })} /><Percent className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /></div></Field>
          <Field label="Customer platform fee ($)" hint="Flat fee added at checkout"><Input type="number" min={0} value={s.commission.platformFee} onChange={(e) => upd("commission", { platformFee: num(e.target.value) })} /></Field>
          <Field label="Minimum payout ($)"><Input type="number" min={0} value={s.commission.minPayout} onChange={(e) => upd("commission", { minPayout: num(e.target.value) })} /></Field>
          <Field label="Payout schedule"><select className={selectCls} value={s.commission.payoutSchedule} onChange={(e) => upd("commission", { payoutSchedule: e.target.value })}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="biweekly">Every 2 weeks</option><option value="monthly">Monthly</option></select></Field>
          <Field label="Tax / VAT (%)"><Input type="number" min={0} value={s.commission.taxRate} onChange={(e) => upd("commission", { taxRate: num(e.target.value) })} /></Field>
        </div><SaveBar label="Commission settings" /></Panel>
      )}

      {tab === "booking" && (
        <Panel title="Booking rules" description="Cancellation and scheduling behaviour"><div className="grid gap-4 sm:grid-cols-2">
          <Field label="Free cancellation window (hours)"><Input type="number" min={0} value={s.booking.cancellationHours} onChange={(e) => upd("booking", { cancellationHours: num(e.target.value) })} /></Field>
          <Field label="Auto-complete orders after (days)" hint="Mark service as completed if the customer does not respond"><Input type="number" min={1} value={s.booking.autoCompleteDays} onChange={(e) => upd("booking", { autoCompleteDays: num(e.target.value) })} /></Field>
          <Field label="Max advance booking (days)"><Input type="number" min={1} value={s.booking.maxAdvanceDays} onChange={(e) => upd("booking", { maxAdvanceDays: num(e.target.value) })} /></Field>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Provider must accept requests" desc="Orders stay pending until accepted" checked={s.booking.requireProviderAccept} onChange={(v) => upd("booking", { requireProviderAccept: v })} />
          <ToggleRow title="Allow rescheduling" desc="Customers may request a new date or time" checked={s.booking.allowReschedule} onChange={(v) => upd("booking", { allowReschedule: v })} />
        </div><SaveBar label="Booking rules" /></Panel>
      )}

      {tab === "payments" && (
        <Panel title="Payment methods" description="Methods offered at checkout"><div className="grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Credit / debit card" desc="Visa, Mastercard, Amex" checked={s.payments.card} onChange={(v) => upd("payments", { card: v })} />
          <ToggleRow title="bKash" desc="Mobile wallet" checked={s.payments.bkash} onChange={(v) => upd("payments", { bkash: v })} />
          <ToggleRow title="Nagad" desc="Mobile wallet" checked={s.payments.nagad} onChange={(v) => upd("payments", { nagad: v })} />
          <ToggleRow title="Cash on service" desc="Customer pays the provider directly" checked={s.payments.cash} onChange={(v) => upd("payments", { cash: v })} />
        </div>
        {!Object.values(s.payments).some(Boolean) && <p className="mt-3 flex items-center gap-2 text-xs font-medium text-rose-600"><AlertTriangle className="h-4 w-4" />At least one payment method must stay enabled.</p>}
        <SaveBar label="Payment settings" /></Panel>
      )}

      {tab === "notifications" && (
        <Panel title="Notification templates" description="Automatic emails and SMS sent by the platform"><div className="grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Order updates — email" checked={s.notifications.orderEmail} onChange={(v) => upd("notifications", { orderEmail: v })} />
          <ToggleRow title="Order updates — SMS" checked={s.notifications.orderSms} onChange={(v) => upd("notifications", { orderSms: v })} />
          <ToggleRow title="Payout alerts — email" checked={s.notifications.payoutEmail} onChange={(v) => upd("notifications", { payoutEmail: v })} />
          <ToggleRow title="Dispute alerts — email" checked={s.notifications.disputeEmail} onChange={(v) => upd("notifications", { disputeEmail: v })} />
          <ToggleRow title="Marketing emails" desc="Promotions and product news" checked={s.notifications.marketing} onChange={(v) => upd("notifications", { marketing: v })} />
          <ToggleRow title="Weekly platform report to admins" checked={s.notifications.weeklyReport} onChange={(v) => upd("notifications", { weeklyReport: v })} />
        </div><SaveBar label="Notification settings" /></Panel>
      )}

      {tab === "security" && (
        <Panel title="Security policy" description="Applies to every administrator"><div className="grid gap-4 sm:grid-cols-2">
          <Field label="Session timeout (minutes)"><Input type="number" min={5} value={s.security.sessionMinutes} onChange={(e) => upd("security", { sessionMinutes: num(e.target.value) })} /></Field>
          <Field label="Minimum password length"><Input type="number" min={6} value={s.security.minPasswordLength} onChange={(e) => upd("security", { minPasswordLength: num(e.target.value) })} /></Field>
          <Field label="Lock account after failed attempts"><Input type="number" min={3} value={s.security.lockoutAttempts} onChange={(e) => upd("security", { lockoutAttempts: num(e.target.value) })} /></Field>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Require 2FA for admins" desc="Enforced at next sign-in" checked={s.security.require2fa} onChange={(v) => upd("security", { require2fa: v })} />
          <ToggleRow title="Require a symbol in passwords" checked={s.security.requireSymbols} onChange={(v) => upd("security", { requireSymbols: v })} />
        </div><SaveBar label="Security policy" /></Panel>
      )}

      {tab === "maintenance" && (
        <Panel title="Maintenance mode" description="Temporarily show a notice to customers and providers">
          <ToggleRow title="Enable maintenance mode" desc="The public website shows the message below" checked={s.maintenance.enabled} onChange={(v) => upd("maintenance", { enabled: v })} />
          {s.maintenance.enabled && <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-500/10 p-3 text-xs font-medium text-amber-700 dark:text-amber-400"><AlertTriangle className="h-4 w-4" />Maintenance mode is ON once you save. Customers will not be able to book.</p>}
          <div className="mt-4"><Field label="Message shown to visitors"><Textarea value={s.maintenance.message} onChange={(e) => upd("maintenance", { message: e.target.value })} /></Field></div>
          <SaveBar label="Maintenance settings" />
        </Panel>
      )}

      {tab === "account" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="My profile" description="Your administrator account">
            <div className="mb-4 flex items-center gap-3"><Avatar className="h-14 w-14"><AvatarFallback className="bg-primary/10 text-base font-bold text-primary">{(me.name || "A").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
              <div><p className="text-sm font-semibold">{me.name || "Admin"}</p><p className="text-xs uppercase tracking-wide text-primary">{session?.user?.role?.replace("_", " ")}</p></div></div>
            <div className="space-y-4"><Field label="Full name"><Input value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} /></Field><Field label="Email"><Input type="email" value={me.email} onChange={(e) => setMe({ ...me, email: e.target.value })} /></Field></div>
            <div className="mt-6 flex justify-end border-t border-border/70 pt-4"><Button onClick={() => toast.success("Profile updated")}><Save className="h-4 w-4" />Save profile</Button></div>
          </Panel>
          <Panel title="Change password" description={`At least ${s.security.minPasswordLength} characters${s.security.requireSymbols ? " with a symbol" : ""}`}>
            <div className="space-y-4">
              <Field label="Current password"><Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
              <Field label="New password"><Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
              <Field label="Confirm new password"><Input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
            </div>
            <div className="mt-6 flex justify-end border-t border-border/70 pt-4"><Button onClick={changePassword}><KeyRound className="h-4 w-4" />Update password</Button></div>
          </Panel>
        </div>
      )}
    </AdminPage>
  );
}
