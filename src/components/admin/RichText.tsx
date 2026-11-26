import React from "react";
import { sanitizeHtml } from "@/lib/richText";
import { cn } from "@/lib/utils";

/** Renders a sanitized rich-text (HTML) description. Plain text renders fine too. */
export default function RichText({ html, className }: { html: string; className?: string }) {
  return <div className={cn("rich-text", className)} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}
