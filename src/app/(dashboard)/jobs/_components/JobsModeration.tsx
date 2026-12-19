"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Briefcase, Building2, CheckCircle2, Loader2, RefreshCw, Search, ShieldAlert, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage } from "@/components/admin/ui";
import { adminJobsApi, type AdminJobPost } from "@/features/jobs/api";

const TABS = ["ALL", "OPEN", "MODERATED", "PAUSED", "CLOSED"] as const;

export default function JobsModeration() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [moderating, setModerating] = useState<AdminJobPost | null>(null);
  const [note, setNote] = useState("");

  const jobsQ = useQuery({
    queryKey: ["admin", "jobs", status],
    queryFn: () => adminJobsApi.list(status),
    retry: 1,
  });

  const modMut = useMutation({
    mutationFn: ({ id, nextStatus, moderationNote }: { id: string; nextStatus: "OPEN" | "MODERATED"; moderationNote?: string }) =>
      adminJobsApi.moderate(id, { status: nextStatus, moderationNote }),
    onSuccess: (_res, vars) => {
      toast.success(vars.nextStatus === "MODERATED" ? "Job circular hidden (moderated)" : "Job circular reopened");
      setModerating(null);
      setNote("");
      qc.invalidateQueries({ queryKey: ["admin", "jobs"] });
    },
    onError: (e: Error) => toast.error(e.message || "Could not update job circular"),
  });

  const rows = useMemo(() => {
    const items = jobsQ.data ?? [];
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        (j.business?.businessName ?? "").toLowerCase().includes(q) ||
        j.role.toLowerCase().includes(q),
    );
  }, [jobsQ.data, search]);

  return (
    <AdminPage>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agency Job Circulars</h1>
          <p className="text-sm text-muted-foreground">
            Review public staff job circulars posted by verified agencies and moderate suspicious or policy-violating posts.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => jobsQ.refetch()} className="gap-1.5 rounded-md">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <Button
              key={t}
              size="sm"
              variant={status === t ? "default" : "outline"}
              onClick={() => setStatus(t)}
              className="rounded-md"
            >
              {t === "ALL" ? "All" : t.charAt(0) + t.slice(1).toLowerCase()}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, agency, role…"
            className="rounded-md pl-9"
          />
        </div>
      </div>

      {jobsQ.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-md border border-dashed p-12 text-center">
          <Briefcase className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="font-semibold">No job circulars found</p>
          <p className="mt-1 text-xs text-muted-foreground">Agency job posts will appear here for moderation.</p>
        </div>
      ) : (
        <div className="divide-y rounded-md border border-border/80 bg-card">
          {rows.map((j) => (
            <div key={j.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-base">{j.title}</h2>
                  <Badge variant="secondary">{j.role.replace(/_/g, " ")}</Badge>
                  <Badge
                    variant={
                      j.status === "OPEN" ? "default" : j.status === "MODERATED" ? "danger" : "outline"
                    }
                  >
                    {j.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <Building2 className="h-3.5 w-3.5" />
                    {j.business?.businessName ?? "Agency"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {j.filledCount}/{j.openings} hired · {j.applicationsCount ?? 0} applicants
                  </span>
                  <span>Posted {new Date(j.createdAt).toLocaleDateString()}</span>
                </div>
                <div
                  className="line-clamp-2 text-sm text-muted-foreground [&_p]:m-0"
                  dangerouslySetInnerHTML={{ __html: j.description }}
                />
                {j.moderationNote && (
                  <p className="rounded-md bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
                    Moderation note: {j.moderationNote}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {j.status !== "MODERATED" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 rounded-md text-rose-600 hover:bg-rose-500/10"
                    onClick={() => {
                      setModerating(j);
                      setNote("");
                    }}
                  >
                    <ShieldAlert className="h-4 w-4" />
                    Moderate
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={modMut.isPending}
                    className="gap-1.5 rounded-md text-emerald-600"
                    onClick={() => modMut.mutate({ id: j.id, nextStatus: "OPEN" })}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Restore / Open
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!moderating} onOpenChange={(o) => !o && setModerating(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Moderate Job Circular</DialogTitle>
            <DialogDescription>
              Hiding &ldquo;{moderating?.title}&rdquo; will remove it from the public /jobs board immediately.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason for moderation (shown to admin audit / agency)…"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setModerating(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={modMut.isPending}
              onClick={() =>
                moderating &&
                modMut.mutate({
                  id: moderating.id,
                  nextStatus: "MODERATED",
                  moderationNote: note.trim() || undefined,
                })
              }
            >
              {modMut.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Hide Job Post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
