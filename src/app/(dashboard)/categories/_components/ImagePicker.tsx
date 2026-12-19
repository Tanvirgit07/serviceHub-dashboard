"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImageIcon, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Cover image for a category: upload a photo OR paste a link. Both end up as one https URL in `value`.
 * `onUpload` stores the file (Cloudinary via the API) and resolves to its URL.
 */
export default function ImagePicker({ value, onChange, onUpload, fallback }: {
  value: string | null; onChange: (url: string | null) => void; onUpload: (file: File) => Promise<string>; fallback?: string;
}) {
  const [mode, setMode] = useState<"upload" | "link">(value && !value.includes("res.cloudinary.com") ? "link" : "upload");
  const [busy, setBusy] = useState(false);
  const [broken, setBroken] = useState(false);
  const [link, setLink] = useState(value && !value.includes("res.cloudinary.com") ? value : "");
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error("Please choose a JPG, PNG or WebP image");
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`Image is too large — please keep it under ${MAX_MB} MB`);
    setBusy(true);
    try { const url = await onUpload(file); setBroken(false); setLink(""); onChange(url); toast.success("Photo uploaded"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed — please try again"); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  const applyLink = (raw: string) => {
    const v = raw.trim();
    if (!v) return onChange(null);
    if (!/^https:\/\/\S+$/i.test(v)) return toast.error("The link must start with https://");
    setBroken(false); onChange(v);
  };

  const shown = value ?? fallback ?? null;
  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/7] overflow-hidden rounded-md border border-dashed border-border bg-muted/30">
        {shown && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="Category cover preview" onError={() => setBroken(true)} className={cn("h-full w-full object-cover", !value && "opacity-50")} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground"><ImageIcon className="h-8 w-8" /><p className="text-sm">{broken ? "We could not load this image" : "No photo yet"}</p></div>
        )}
        {busy && <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/70 text-sm font-medium backdrop-blur-sm"><Loader2 className="h-5 w-5 animate-spin" />Uploading…</div>}
        {!value && !busy && fallback && <span className="absolute bottom-2 left-2 rounded bg-background/90 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">Default photo shown</span>}
      </div>

      <div role="tablist" aria-label="Photo source" className="inline-flex rounded-md bg-muted p-1">
        {([["upload", "Upload photo", Upload], ["link", "Use a link", Link2]] as const).map(([m, label, Icon]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={cn("inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors", mode === m ? "bg-background" : "text-muted-foreground hover:text-foreground")}>
            <Icon className="h-3.5 w-3.5" />{label}
          </button>
        ))}
      </div>

      {mode === "upload" ? (
        <div className="flex flex-wrap items-center gap-3">
          <input ref={fileRef} type="file" accept={TYPES.join(",")} className="sr-only" aria-label="Choose a photo" onChange={(e) => pick(e.target.files?.[0])} />
          <Button type="button" variant="outline" className="h-9 gap-1.5 rounded-md text-xs font-semibold" disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="h-3.5 w-3.5" />{value ? "Replace photo" : "Choose photo"}</Button>
          <p className="text-xs text-muted-foreground">JPG, PNG or WebP · up to {MAX_MB} MB · wide photos look best</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Input value={link} onChange={(e) => setLink(e.target.value)} onBlur={() => applyLink(link)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(link); } }}
            placeholder="https://example.com/photo.jpg" aria-label="Image link" inputMode="url" className="h-9 rounded-md text-sm" />
          <p className="text-xs text-muted-foreground">Paste a direct link to the picture, then press Enter or click outside.</p>
        </div>
      )}

      {value && <Button type="button" variant="ghost" className="h-8 gap-1.5 rounded-md px-3 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => { onChange(null); setLink(""); setBroken(false); }}><Trash2 className="h-3.5 w-3.5" />Remove photo</Button>}
    </div>
  );
}
