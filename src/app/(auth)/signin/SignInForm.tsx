"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ShieldCheck, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignInForm() {
  const router = useRouter();
  // Development convenience only: prefill the seeded demo account (never in production builds).
  const prefill = process.env.NODE_ENV !== "production";
  const backend = process.env.NEXT_PUBLIC_ADMIN_BACKEND_AUTH === "true";
  const [email, setEmail] = useState(prefill ? "admin@servicehub.com" : "");
  const [password, setPassword] = useState(prefill ? (backend ? "Admin@12345" : "admin123") : "");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) return toast.error(res.error);
    toast.success("Welcome back!");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-blue-300/20 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><Wrench className="h-5 w-5" /></div>
          <span className="text-xl font-bold">ServiceHub</span>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-bold leading-tight">Run the whole marketplace from one place.</h2>
          <p className="mt-3 text-sm text-primary-foreground/80">Manage customers, providers, services, orders, payments and disputes with full platform visibility.</p>
        </div>
        <p className="relative text-xs text-primary-foreground/70">© {new Date().getFullYear()} ServiceHub. Admin console.</p>
      </div>

      <div className="flex items-center justify-center bg-background px-4 py-10">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div>
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary"><ShieldCheck className="h-3.5 w-3.5" />Admin access only</div>
            <h1 className="text-2xl font-bold tracking-tight">Sign in to Admin</h1>
            <p className="mt-1 text-sm text-muted-foreground">Use your administrator credentials.</p>
          </div>
          <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required className="pr-10" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label="Toggle password">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            </div>
          </div>
          <Button type="submit" className="h-10 w-full" disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}Sign in</Button>
          <div className="rounded-xl border border-dashed border-border bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">Demo accounts</p>
            <p>Super admin: admin@servicehub.com / admin123</p>
            <p>Support: support@servicehub.com / support123</p>
          </div>
        </form>
      </div>
    </div>
  );
}
