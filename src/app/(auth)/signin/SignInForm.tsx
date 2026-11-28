"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import {
  Eye, EyeOff, Loader2, ShieldCheck, Mail, Lock,
  BarChart3, Users, ClipboardList, Zap, Droplets, Home, Wrench,
} from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/* ── stat card on left panel ── */
function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/4 px-4 py-3">
      <div className={`h-2 w-2 shrink-0 rounded-full ${color}`} />
      <div className="min-w-0">
        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-white/40">{label}</p>
        <p className="text-sm font-bold text-white">{value}</p>
      </div>
    </div>
  );
}

/* ── feature row item ── */
function Feature({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15">
        <Icon className="h-3.5 w-3.5 text-primary" />
      </div>
      <p className="text-sm text-white/60">{text}</p>
    </div>
  );
}

export default function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error || !res?.ok) {
      setLoading(false);
      return toast.error(res?.error || "Sign in failed. Please try again.");
    }
    toast.success("Welcome back!");
    // Full navigation so the fresh session cookie is sent to the server/middleware (no stale router cache).
    const cb = new URLSearchParams(window.location.search).get("callbackUrl");
    const target = cb && cb.startsWith("/") && !cb.startsWith("//") && !cb.startsWith("/signin") ? cb : "/";
    window.location.assign(target);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1fr]">

      {/* ══════════════ LEFT PANEL ══════════════ */}
      <div className="relative hidden overflow-hidden bg-[#0a0f1e] lg:flex lg:flex-col">

        {/* Full-cover background illustration */}
        <div className="absolute inset-0">
          <Image
            src="/admin-signin-illustration.jpg"
            alt="ServiceHub admin platform overview"
            fill
            className="object-cover object-center"
            priority
          />
          {/* Strong dark overlay — readable text at all times */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#0a0f1e]/95 via-[#0a0f1e]/80 to-[#0a0f1e]/60" />
        </div>

        {/* Subtle accent glows */}
        <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 -translate-y-1/3 translate-x-1/3 rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 translate-y-1/4 -translate-x-1/4 rounded-full bg-indigo-500/10 blur-3xl" />

        {/* Content wrapper */}
        <div className="relative flex h-full flex-col justify-between px-12 py-10">

          {/* ── Top: Logo ── */}
          <div>
            <Image
              src="/logo-white.png"
              alt="ServiceHub"
              width={160}
              height={44}
              className="h-auto w-40 object-contain"
              priority
            />
            <span className="mt-2 inline-block rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/50">
              Admin Console
            </span>
          </div>

          {/* ── Mid: Headline + features ── */}
          <div className="max-w-sm space-y-8">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary">
                Command Center
              </p>
              <h2 className="text-[2rem] font-bold leading-[1.2] text-white">
                Everything you need<br />to run the platform.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/50">
                Full control over customers, providers, services, orders, payments and disputes — in one secure place.
              </p>
            </div>

            {/* Features */}
            <div className="space-y-3">
              <Feature icon={BarChart3} text="Real-time analytics & revenue insights" />
              <Feature icon={Users}     text="Manage customers, providers & staff" />
              <Feature icon={ClipboardList} text="Orders, bookings & dispute resolution" />
              <Feature icon={Home}      text="Service & category management" />
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-2">
              <StatCard label="Active Orders"  value="1,284"  color="bg-emerald-400" />
              <StatCard label="Providers"      value="348"    color="bg-sky-400"     />
              <StatCard label="Customers"      value="12.4k"  color="bg-violet-400"  />
              <StatCard label="Revenue / mo."  value="৳2.1M"  color="bg-primary"    />
            </div>

            {/* Service category pills */}
            <div className="flex flex-wrap gap-2">
              {[
                { icon: Home,    label: "Home Repair" },
                { icon: Zap,     label: "Electrical"  },
                { icon: Droplets,label: "Plumbing"    },
                { icon: Wrench,  label: "Maintenance" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-1.5 rounded-full border border-white/8 bg-white/5 px-3 py-1 text-[11px] font-medium text-white/60"
                >
                  <Icon className="h-3 w-3 text-primary" />
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* ── Bottom: copyright ── */}
          <p className="text-[11px] text-white/25">
            © {new Date().getFullYear()} ServiceHub. All rights reserved.
          </p>
        </div>
      </div>

      {/* ══════════════ RIGHT PANEL — Form ══════════════ */}
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-14">

        {/* Mobile logo */}
        <div className="mb-10 lg:hidden">
          <Image
            src="/logo.png"
            alt="ServiceHub"
            width={140}
            height={38}
            className="h-auto w-36 object-contain"
          />
        </div>

        <div className="w-full max-w-[380px]">

          {/* Header */}
          <div className="mb-8 space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-[11px] font-semibold text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Authorized access only
            </div>
            <h1 className="text-[26px] font-bold tracking-tight text-foreground">
              Sign in to Admin
            </h1>
            <p className="text-sm text-muted-foreground">
              Enter your administrator credentials below.
            </p>
          </div>

          {/* ── Form ── */}
          <form onSubmit={submit} className="space-y-4">

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">
                Email address
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-muted-foreground/70" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@servicehub.com"
                  required
                  className="h-11 rounded-lg border-border/70 pl-10 text-sm shadow-xs focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/30"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-muted-foreground/70" />
                <Input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="h-11 rounded-lg border-border/70 pl-10 pr-11 text-sm shadow-xs focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/30"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 transition-colors hover:text-foreground"
                  aria-label="Toggle password visibility"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <Button
              type="submit"
              disabled={loading}
              className="mt-2 h-11 w-full rounded-lg text-sm font-semibold tracking-wide shadow-sm transition-all duration-150 hover:opacity-90 active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>

          {/* Divider + trust note */}
          <div className="mt-8 flex items-center gap-3">
            <div className="h-px flex-1 bg-border/60" />
            <p className="text-[11px] text-muted-foreground/50">Secured by ServiceHub</p>
            <div className="h-px flex-1 bg-border/60" />
          </div>
          <p className="mt-4 text-center text-[11px] text-muted-foreground/40">
            © {new Date().getFullYear()} ServiceHub. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
