"use client";

import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Bell, Loader2, RefreshCw, CalendarClock, Check, CreditCard, Globe, KeyRound, Lock, Receipt, Save, Settings2, ShieldCheck, UserRound, Wallet, Wrench } from "lucide-react";
import { AdminPage } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { Pick } from "../../_components/kit-a";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { USE_BACKEND_SETTINGS } from "@/lib/backend";
import { settingsApi, type SettingsGroup } from "@/features/settings/api";
import { SETTINGS_KEY, useSettings } from "@/features/settings/hooks";
import { errorMessage } from "@/features/customers/hooks";
import { CURRENCY_LIST, useCurrency, type CurrencyCode } from "@/lib/currency";

const KEY = "sh_admin_settings_v1";
const DEFAULTS = {
  general: { name: "ServiceHub", supportEmail: "ahmmedtanvir009@gmail.com", currency: "USD", timezone: "Asia/Dhaka", language: "English", logoUrl: null as string | null },
  commission: { defaultRate: 10, platformFee: 5, minPayout: 50, payoutSchedule: "weekly", taxRate: 0 },
  booking: { cancellationHours: 24, autoCompleteDays: 3, maxAdvanceDays: 30, requireProviderAccept: true, allowReschedule: true },
  payments: { card: true, bkash: true, nagad: true, cash: true },
  cash: { maxOrderAmount: 500, maxProviderDue: 300, maxNoShows: 3, noShowWindowDays: 90 },
  notifications: { orderEmail: true, orderSms: false, payoutEmail: true, disputeEmail: true, marketing: false, weeklyReport: true },
  security: { require2fa: true, sessionMinutes: 120, minPasswordLength: 10, requireSymbols: true, lockoutAttempts: 5 },
  maintenance: { enabled: false, message: "We are performing scheduled maintenance and will be back shortly." },
};
type Settings = typeof DEFAULTS;
type Section = keyof Settings;


function SPanel({ icon: Icon, title, description, children }: { icon: React.ElementType; title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-md border border-border/70 bg-card">
      <div className="flex items-start gap-3.5 border-b border-border/60 bg-muted/30 px-6 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
        <div><h2 className="text-lg font-bold tracking-tight">{title}</h2><p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">{description}</p></div>
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}
function Affix({ prefix, suffix, children }: { prefix?: string; suffix?: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      {prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{prefix}</span>}
      {children}
      {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">{suffix}</span>}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <div className="space-y-2"><Label className="text-sm font-semibold">{label}</Label>{children}{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div>;
}
function ToggleRow({ title, desc, checked, onChange }: { title: string; desc?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 rounded-md border p-3.5 transition-colors sm:p-4", checked ? "border-primary/30 bg-primary/5" : "border-border/70 bg-background")}>
      <div><p className="text-sm font-semibold">{title}</p>{desc && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{desc}</p>}</div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}

export default function SettingsTabs() {
  const { data: session, update: updateSession } = useSession();
  const { currency: viewCurrency, manual: manualCurrency, country: detectedCountry, setCurrency: setViewCurrency, resetAuto: resetViewCurrency } = useCurrency();
  const [tab, setTab] = useState("general");
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [saved, setSaved] = useState<Settings>(DEFAULTS);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [me, setMe] = useState({ name: "", email: "" });
  const logoInputRef = useRef<HTMLInputElement>(null);

  const qc = useQueryClient();
  const remote = useSettings();
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Live mode: the server is the source of truth. Dummy mode keeps using localStorage.
  useEffect(() => { if (USE_BACKEND_SETTINGS && remote.data) { const v = { ...DEFAULTS, ...remote.data } as Settings; setS(v); setSaved(v); } }, [remote.data]);
  useEffect(() => { if (USE_BACKEND_SETTINGS) return; try { const raw = localStorage.getItem(KEY); if (raw) { const v = { ...DEFAULTS, ...JSON.parse(raw) }; setS(v); setSaved(v); } } catch { /* ignore */ } }, []);
  useEffect(() => { setMe((m) => ({ name: m.name || session?.user?.name || "", email: m.email || session?.user?.email || "" })); }, [session]);

  const upd = <K extends Section>(sec: K, patch: Partial<Settings[K]>) => setS((p) => ({ ...p, [sec]: { ...p[sec], ...patch } }));
  const save = async (label: string) => {
    if (USE_BACKEND_SETTINGS) {
      // Send only the groups that changed; each PATCH is validated and audited by the server.
      const changed = (Object.keys(s) as SettingsGroup[]).filter((k) => JSON.stringify(s[k]) !== JSON.stringify(saved[k]));
      if (changed.length === 0) return toast.message("Nothing to save");
      setSaving(true);
      const done: Partial<Settings> = {};
      try {
        for (const k of changed) { (done as Record<string, unknown>)[k] = await settingsApi.update(k, s[k]); }
        toast.success(`${label} saved`);
      } catch (e) { toast.error(errorMessage(e)); }
      // Groups that saved take the server's (validated / sanitized) value; a failed group keeps the admin's edits.
      setSaved((cur) => ({ ...cur, ...done }));
      setS((cur) => ({ ...cur, ...done }));
      setSaving(false);
      qc.invalidateQueries({ queryKey: SETTINGS_KEY });
      qc.invalidateQueries({ queryKey: ["admin", "audit"] });
      return;
    }
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } setSaved(s); toast.success(`${label} saved`); };
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);
  const loadingRemote = USE_BACKEND_SETTINGS && remote.isLoading;
  const discard = () => { setS(saved); toast.message("Changes discarded"); };
  const num = (v: string) => (v === "" ? 0 : Number(v));

  const SaveBar = ({ label }: { label: string }) => <div className="mt-6 flex justify-end"><Button disabled={saving} className="h-9 gap-2 rounded-md px-5 text-sm font-semibold" onClick={() => save(label)}><Save className="h-4 w-4" />Save {label.toLowerCase()}</Button></div>;

  const changePassword = async () => {
    if (pw.next.length < s.security.minPasswordLength) return toast.error(`New password must be at least ${s.security.minPasswordLength} characters`);
    if (s.security.requireSymbols && !/[^A-Za-z0-9]/.test(pw.next)) return toast.error("Password must include a symbol");
    if (pw.next !== pw.confirm) return toast.error("Passwords do not match");
    if (!pw.current) return toast.error("Enter your current password");
    if (USE_BACKEND_SETTINGS) {
      setSavingPassword(true);
      try {
        await settingsApi.changePassword({ currentPassword: pw.current, newPassword: pw.next });
        setPw({ current: "", next: "", confirm: "" });
        toast.success("Password updated");
      } catch (e) {
        toast.error(errorMessage(e));
      } finally {
        setSavingPassword(false);
      }
      return;
    }
    setPw({ current: "", next: "", confirm: "" }); toast.success("Password updated");
  };

  const saveProfile = async () => {
    const trimmed = me.name.trim();
    if (trimmed.length < 2) return toast.error("Name must be at least 2 characters");
    if (USE_BACKEND_SETTINGS) {
      setSavingProfile(true);
      try {
        const updated = await settingsApi.updateProfile({ name: trimmed });
        setMe((m) => ({ ...m, name: updated.name }));
        await updateSession({ name: updated.name }).catch(() => undefined);
        toast.success("Profile updated");
      } catch (e) {
        toast.error(errorMessage(e));
      } finally {
        setSavingProfile(false);
      }
      return;
    }
    toast.success("Profile updated");
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!USE_BACKEND_SETTINGS) {
      toast.info("Logo upload requires backend mode");
      return;
    }
    setUploadingLogo(true);
    try {
      const { logoUrl } = await settingsApi.uploadLogo(file);
      setS((p) => ({ ...p, general: { ...p.general, logoUrl } }));
      setSaved((p) => ({ ...p, general: { ...p.general, logoUrl } }));
      qc.invalidateQueries({ queryKey: SETTINGS_KEY });
      toast.success("Platform logo updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  const tabs = [
    { value: "general", label: "General", hint: "Brand & regional defaults", icon: Settings2 },
    { value: "commission", label: "Commission & fees", hint: "Rates, payouts & tax", icon: Receipt },
    { value: "booking", label: "Booking rules", hint: "Cancellation & scheduling", icon: CalendarClock },
    { value: "payments", label: "Payments", hint: "Methods at checkout", icon: CreditCard },
    { value: "notifications", label: "Notifications", hint: "Automatic emails", icon: Bell },
    { value: "security", label: "Security", hint: "Admin security policy", icon: Lock },
    { value: "maintenance", label: "Maintenance", hint: "Pause the public site", icon: Wrench },
    { value: "account", label: "My account", hint: "Profile & password", icon: UserRound },
  ];

  if (loadingRemote) return (
    <AdminPage>
      <div className="rounded-md border border-border/70 bg-card p-6 sm:p-8 space-y-4">
        <div className="h-6 w-48 animate-pulse rounded bg-muted" />
        <div className="h-4 w-72 animate-pulse rounded bg-muted/60" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <div className="space-y-2 rounded-md border bg-card p-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-11 w-full animate-pulse rounded-md bg-muted" />
          ))}
        </div>
        <div className="space-y-4 rounded-md border bg-card p-6">
          <div className="h-5 w-40 animate-pulse rounded bg-muted" />
          <div className="h-11 w-full animate-pulse rounded-md bg-muted/60" />
          <div className="h-11 w-full animate-pulse rounded-md bg-muted/60" />
          <div className="h-24 w-full animate-pulse rounded-md bg-muted/50" />
        </div>
      </div>
    </AdminPage>
  );
  if (USE_BACKEND_SETTINGS && remote.isError) {
    return <AdminPage><div className="flex flex-col items-center gap-4 py-24 text-center"><p className="font-semibold">Could not load settings</p><p className="text-sm text-muted-foreground">{errorMessage(remote.error)}</p><Button variant="outline" className="h-9 gap-2 rounded-md px-4 text-sm" onClick={() => remote.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div></AdminPage>;
  }

  return (
    <AdminPage className={dirty ? "pb-28" : undefined}>
      {/* Hero: platform status + quick facts */}
      <section className="relative overflow-hidden rounded-md border border-border/70 bg-card p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Platform settings</h1>
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", saved.maintenance.enabled ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600")}>
                <span className={cn("h-1.5 w-1.5 rounded-full", saved.maintenance.enabled ? "bg-amber-500" : "bg-emerald-500")} />{saved.maintenance.enabled ? "Maintenance mode" : "Platform live"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">Configure how ServiceHub behaves for customers, providers and staff. Changes apply as soon as you save.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[520px]">
            {[
              { icon: Wallet, label: "Commission", value: `${saved.commission.defaultRate}%`, tab: "commission" },
              { icon: CreditCard, label: "Payment methods", value: `${Object.values(saved.payments).filter(Boolean).length} on`, tab: "payments" },
              { icon: ShieldCheck, label: "2FA for admins", value: saved.security.require2fa ? "Required" : "Optional", tab: "security" },
              { icon: Globe, label: "Currency", value: saved.general.currency, tab: "general" },
            ].map((t) => (
              <button key={t.label} type="button" onClick={() => setTab(t.tab)} className="group rounded-md border border-border/70 bg-background p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"><t.icon className="h-4 w-4" /></span>
                <p className="mt-2.5 text-base font-bold leading-none">{t.value}</p><p className="mt-1 text-xs text-muted-foreground">{t.label}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="rounded-md border border-border/70 bg-card p-2.5 lg:sticky lg:top-24">
          <p className="px-3 pb-2 pt-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Settings</p>
          <div className="flex gap-1.5 overflow-x-auto lg:flex-col lg:gap-1 lg:overflow-visible">
            {tabs.map((t) => {
              const Icon = t.icon; const active = tab === t.value;
              return (
                <button key={t.value} type="button" onClick={() => setTab(t.value)}
                  className={cn("flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-left transition-all lg:w-full", active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-md", active ? "bg-primary-foreground/15" : "bg-muted")}><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0"><span className="block whitespace-nowrap text-sm font-semibold lg:whitespace-normal">{t.label}</span><span className={cn("hidden text-[11px] lg:block", active ? "text-primary-foreground/75" : "text-muted-foreground")}>{t.hint}</span></span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">

      {tab === "general" && (
        <SPanel icon={Settings2} title="General" description="Brand and regional defaults"><div className="grid gap-6 sm:grid-cols-2">
          <Field label="Platform name"><Input className="h-10 rounded-md text-sm" value={s.general.name} onChange={(e) => upd("general", { name: e.target.value })} /></Field>
          <Field label="Support email"><Input className="h-10 rounded-md text-sm" type="email" value={s.general.supportEmail} onChange={(e) => upd("general", { supportEmail: e.target.value })} /></Field>
          <Field label="Currency"><Pick label="Currency" value={s.general.currency} onChange={(v) => upd("general", { currency: v })} options={["USD", "BDT", "INR", "EUR", "GBP", "AED"].map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Your view currency" hint={detectedCountry ? `Auto-detected: ${detectedCountry.name}` : "Auto-detected by country"}>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <Pick
                  label="Your view currency"
                  value={viewCurrency}
                  onChange={(v) => {
                    setViewCurrency(v as CurrencyCode);
                    toast.success(`Dashboard currency switched to ${v}`);
                  }}
                  options={CURRENCY_LIST.map((c) => ({ value: c.code, label: `${c.symbol.trim()} · ${c.code} — ${c.name}` }))}
                />
              </div>
              {manualCurrency && (
                <Button type="button" variant="outline" className="h-9 rounded-md px-3 text-xs" onClick={() => { resetViewCurrency(); toast.success("Reset to auto-detected currency"); }}>
                  Auto
                </Button>
              )}
            </div>
          </Field>
          <Field label="Timezone"><Pick label="Timezone" value={s.general.timezone} onChange={(v) => upd("general", { timezone: v })} options={["Asia/Dhaka", "UTC", "Asia/Kolkata", "Europe/London"].map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Default language"><Pick label="Default language" value={s.general.language} onChange={(v) => upd("general", { language: v })} options={["English", "Bangla"].map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Logo" hint="PNG or SVG, up to 1 MB"><div className="flex items-center gap-4 rounded-md border border-border/70 bg-muted/20 p-3"><div className="flex h-10 w-24 items-center justify-center rounded-md bg-background ring-1 ring-border">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={s.general.logoUrl || "/logo.png"} alt="Current logo" className="h-6 w-auto" /></div><input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleLogoUpload} /><Button type="button" variant="outline" disabled={uploadingLogo} className="h-9 rounded-md px-3.5 text-xs" onClick={() => logoInputRef.current?.click()}>{uploadingLogo ? "Uploading…" : "Upload new"}</Button></div></Field>
        </div><SaveBar label="General settings" /></SPanel>
      )}

      {tab === "commission" && (
        <SPanel icon={Receipt} title="Commission & fees" description="Defaults used when a category has no custom rate"><div className="grid gap-6 sm:grid-cols-2">
          <Field label="Default commission" hint="Charged to providers on each completed order"><Affix prefix="" suffix="%"><Input className="h-10 rounded-md text-sm pr-10" type="number" min={0} max={50} value={s.commission.defaultRate} onChange={(e) => upd("commission", { defaultRate: num(e.target.value) })} /></Affix></Field>
          <Field label="Customer platform fee" hint="Flat fee added at checkout"><Affix prefix="$" suffix=""><Input className="h-10 rounded-md text-sm pl-9" type="number" min={0} value={s.commission.platformFee} onChange={(e) => upd("commission", { platformFee: num(e.target.value) })} /></Affix></Field>
          <Field label="Minimum payout"><Affix prefix="$" suffix=""><Input className="h-10 rounded-md text-sm pl-9" type="number" min={0} value={s.commission.minPayout} onChange={(e) => upd("commission", { minPayout: num(e.target.value) })} /></Affix></Field>
          <Field label="Payout schedule"><Pick label="Payout schedule" value={s.commission.payoutSchedule} onChange={(v) => upd("commission", { payoutSchedule: v })} options={[{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "biweekly", label: "Every 2 weeks" }, { value: "monthly", label: "Monthly" }]} /></Field>
          <Field label="Tax / VAT"><Affix prefix="" suffix="%"><Input className="h-10 rounded-md text-sm pr-10" type="number" min={0} value={s.commission.taxRate} onChange={(e) => upd("commission", { taxRate: num(e.target.value) })} /></Affix></Field>
        </div><SaveBar label="Commission settings" /></SPanel>
      )}

      {tab === "booking" && (
        <SPanel icon={CalendarClock} title="Booking rules" description="Cancellation and scheduling behaviour"><div className="grid gap-6 sm:grid-cols-2">
          <Field label="Free cancellation window"><Affix prefix="" suffix="hours"><Input className="h-10 rounded-md text-sm pr-16" type="number" min={0} value={s.booking.cancellationHours} onChange={(e) => upd("booking", { cancellationHours: num(e.target.value) })} /></Affix></Field>
          <Field label="Auto-complete orders after" hint="Mark service as completed if the customer does not respond"><Affix prefix="" suffix="days"><Input className="h-10 rounded-md text-sm pr-14" type="number" min={1} value={s.booking.autoCompleteDays} onChange={(e) => upd("booking", { autoCompleteDays: num(e.target.value) })} /></Affix></Field>
          <Field label="Max advance booking"><Affix prefix="" suffix="days"><Input className="h-10 rounded-md text-sm pr-14" type="number" min={1} value={s.booking.maxAdvanceDays} onChange={(e) => upd("booking", { maxAdvanceDays: num(e.target.value) })} /></Affix></Field>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Provider must accept requests" desc="Orders stay pending until accepted" checked={s.booking.requireProviderAccept} onChange={(v) => upd("booking", { requireProviderAccept: v })} />
          <ToggleRow title="Allow rescheduling" desc="Customers may request a new date or time" checked={s.booking.allowReschedule} onChange={(v) => upd("booking", { allowReschedule: v })} />
        </div><SaveBar label="Booking rules" /></SPanel>
      )}

      {tab === "payments" && (
        <SPanel icon={CreditCard} title="Payment methods" description="Methods offered at checkout"><div className="grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Credit / debit card" desc="Visa, Mastercard, Amex" checked={s.payments.card} onChange={(v) => upd("payments", { card: v })} />
          <ToggleRow title="bKash" desc="Mobile wallet" checked={s.payments.bkash} onChange={(v) => upd("payments", { bkash: v })} />
          <ToggleRow title="Nagad" desc="Mobile wallet" checked={s.payments.nagad} onChange={(v) => upd("payments", { nagad: v })} />
          <ToggleRow title="Cash on service" desc="Customer pays the provider directly" checked={s.payments.cash} onChange={(v) => upd("payments", { cash: v })} />
        </div>
        {!Object.values(s.payments).some(Boolean) && <p className="mt-3 flex items-center gap-2 text-xs font-medium text-rose-600"><AlertTriangle className="h-4 w-4" />At least one payment method must stay enabled.</p>}

        <div className="mt-8 border-t border-border/60 pt-6">
          <h3 className="text-base font-bold">Cash on service — safety limits</h3>
          <p className="mt-1 text-sm text-muted-foreground">Cash is collected by the provider, so the platform protects itself and customers. Amounts are in the platform currency. Enter 0 for no limit. Cash jobs are always completed with a 4-digit code the customer reads out.</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Field label="Largest cash order" hint="Bigger bookings must be paid by card"><Affix prefix="$" suffix=""><Input className="h-10 rounded-md text-sm pl-9" type="number" min={0} value={s.cash.maxOrderAmount} onChange={(e) => upd("cash", { maxOrderAmount: num(e.target.value) })} /></Affix></Field>
            <Field label="Provider cash dues limit" hint="A provider who owes this much commission gets no new cash bookings until it is netted off their card earnings"><Affix prefix="$" suffix=""><Input className="h-10 rounded-md text-sm pl-9" type="number" min={0} value={s.cash.maxProviderDue} onChange={(e) => upd("cash", { maxProviderDue: num(e.target.value) })} /></Affix></Field>
            <Field label="Customer no-shows allowed" hint="At this many no-shows the customer loses the cash option"><Input className="h-10 rounded-md text-sm" type="number" min={0} max={50} value={s.cash.maxNoShows} onChange={(e) => upd("cash", { maxNoShows: Math.round(num(e.target.value)) })} /></Field>
            <Field label="No-show look-back period" hint="Only no-shows inside this window count"><Affix prefix="" suffix="days"><Input className="h-10 rounded-md text-sm pr-14" type="number" min={1} max={365} value={s.cash.noShowWindowDays} onChange={(e) => upd("cash", { noShowWindowDays: Math.round(num(e.target.value)) })} /></Affix></Field>
          </div>
        </div>
        <SaveBar label="Payment settings" /></SPanel>
      )}

      {tab === "notifications" && (
        <SPanel icon={Bell} title="Notification templates" description="Automatic emails sent by the platform"><div className="grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Order updates — email" checked={s.notifications.orderEmail} onChange={(v) => upd("notifications", { orderEmail: v })} />
          <ToggleRow title="Payout alerts — email" checked={s.notifications.payoutEmail} onChange={(v) => upd("notifications", { payoutEmail: v })} />
          <ToggleRow title="Dispute alerts — email" checked={s.notifications.disputeEmail} onChange={(v) => upd("notifications", { disputeEmail: v })} />
          <ToggleRow title="Marketing emails" desc="Promotions and product news" checked={s.notifications.marketing} onChange={(v) => upd("notifications", { marketing: v })} />
          <ToggleRow title="Weekly platform report to admins" checked={s.notifications.weeklyReport} onChange={(v) => upd("notifications", { weeklyReport: v })} />
        </div><SaveBar label="Notification settings" /></SPanel>
      )}

      {tab === "security" && (
        <SPanel icon={Lock} title="Security policy" description="Applies to every administrator"><div className="grid gap-6 sm:grid-cols-2">
          <Field label="Session timeout"><Affix prefix="" suffix="minutes"><Input className="h-10 rounded-md text-sm pr-20" type="number" min={5} value={s.security.sessionMinutes} onChange={(e) => upd("security", { sessionMinutes: num(e.target.value) })} /></Affix></Field>
          <Field label="Minimum password length"><Affix prefix="" suffix="characters"><Input className="h-10 rounded-md text-sm pr-24" type="number" min={6} value={s.security.minPasswordLength} onChange={(e) => upd("security", { minPasswordLength: num(e.target.value) })} /></Affix></Field>
          <Field label="Lock account after failed attempts"><Affix prefix="" suffix="attempts"><Input className="h-10 rounded-md text-sm pr-20" type="number" min={3} value={s.security.lockoutAttempts} onChange={(e) => upd("security", { lockoutAttempts: num(e.target.value) })} /></Affix></Field>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ToggleRow title="Require 2FA for admins" desc="Enforced at next sign-in" checked={s.security.require2fa} onChange={(v) => upd("security", { require2fa: v })} />
          <ToggleRow title="Require a symbol in passwords" checked={s.security.requireSymbols} onChange={(v) => upd("security", { requireSymbols: v })} />
        </div><SaveBar label="Security policy" /></SPanel>
      )}

      {tab === "maintenance" && (
        <SPanel icon={Wrench} title="Maintenance mode" description="Temporarily show a notice to customers and providers">
          <ToggleRow title="Enable maintenance mode" desc="The public website shows the message below" checked={s.maintenance.enabled} onChange={(v) => upd("maintenance", { enabled: v })} />
          {s.maintenance.enabled && <p className="mt-3 flex items-center gap-2 rounded-md bg-amber-500/10 p-3 text-xs font-medium text-amber-700 dark:text-amber-400"><AlertTriangle className="h-4 w-4" />Maintenance mode is ON once you save. Customers will not be able to book.</p>}
          <div className="mt-4"><Field label="Message shown to visitors"><RichTextEditor value={s.maintenance.message} onChange={(v) => upd("maintenance", { message: v })} placeholder="Tell visitors what is happening and when you will be back…" minHeight={160} /></Field></div>
          <SaveBar label="Maintenance settings" />
        </SPanel>
      )}

      {tab === "account" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <SPanel icon={UserRound} title="My profile" description="Your administrator account">
            <div className="mb-4 flex items-center gap-3"><Avatar className="h-14 w-14"><AvatarFallback className="bg-primary/10 text-base font-bold text-primary">{(me.name || "A").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
              <div><p className="text-sm font-semibold">{me.name || "Admin"}</p><p className="text-xs uppercase tracking-wide text-primary">{session?.user?.role?.replace("_", " ")}</p></div></div>
            <div className="space-y-4"><Field label="Full name"><Input className="h-10 rounded-md text-sm" value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} /></Field><Field label="Email"><Input className="h-10 rounded-md text-sm" type="email" value={me.email} onChange={(e) => setMe({ ...me, email: e.target.value })} /></Field></div>
            <div className="mt-6 flex justify-end"><Button disabled={savingProfile} className="h-9 gap-2 rounded-md px-5 text-sm font-semibold" onClick={saveProfile}><Save className="h-4 w-4" />{savingProfile ? "Saving…" : "Save profile"}</Button></div>
          </SPanel>
          <SPanel icon={KeyRound} title="Change password" description={`At least ${s.security.minPasswordLength} characters${s.security.requireSymbols ? " with a symbol" : ""}`}>
            <div className="space-y-4">
              <Field label="Current password"><Input className="h-10 rounded-md text-sm" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
              <Field label="New password"><Input className="h-10 rounded-md text-sm" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
                {pw.next && (() => { const rules = [pw.next.length >= s.security.minPasswordLength, /[A-Z]/.test(pw.next) && /[a-z]/.test(pw.next), /\d/.test(pw.next), /[^A-Za-z0-9]/.test(pw.next)]; const sc = rules.filter(Boolean).length; return (
                  <div className="space-y-1.5 pt-1"><div className="flex gap-1.5">{[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= sc ? (sc <= 1 ? "bg-rose-500" : sc <= 2 ? "bg-amber-500" : "bg-emerald-500") : "bg-muted")} />)}</div>
                    <p className="text-xs text-muted-foreground">{["Too weak", "Weak", "Fair", "Good", "Strong"][sc]}</p></div>); })()}</Field>
              <Field label="Confirm new password"><Input className="h-10 rounded-md text-sm" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
            </div>
            <div className="mt-6 flex justify-end"><Button disabled={savingPassword} className="h-9 gap-2 rounded-md px-5 text-sm font-semibold" onClick={changePassword}><KeyRound className="h-4 w-4" />{savingPassword ? "Updating…" : "Update password"}</Button></div>
          </SPanel>
        </div>
      )}
        </div>
      </div>
      {dirty && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-md border border-border bg-card/95 p-3 pl-5 shadow-2xl backdrop-blur lg:left-[calc(50%+144px)] lg:right-auto lg:w-[640px] lg:-translate-x-1/2">
          <p className="flex items-center gap-2 text-sm font-medium"><span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />You have unsaved changes</p>
          <div className="flex items-center gap-2"><Button variant="ghost" className="h-9 rounded-md px-3.5 text-xs" onClick={discard}>Discard</Button><Button disabled={saving} className="h-9 gap-2 rounded-md px-4 text-xs font-semibold" onClick={() => save("Settings")}><Save className="h-3.5 w-3.5" />Save changes</Button></div>
        </div>
      )}
    </AdminPage>
  );
}
