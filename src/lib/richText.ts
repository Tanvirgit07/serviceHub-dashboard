/** Helpers for rich-text (HTML) descriptions written with the Quill editor. */

const ALLOWED = new Set(["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "h1", "h2", "h3", "blockquote", "a"]);

/** Plain text version of an HTML string (for cards, previews and search). */
export function stripHtml(html: string | undefined | null): string {
  if (!html) return "";
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|li|h[1-6]|blockquote)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Keep only a small safe subset of tags (no attributes except a safe href on links). */
export function sanitizeHtml(html: string | undefined | null): string {
  if (!html) return "";
  const cleaned = html
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi, (full, tag: string, attrs: string) => {
      const name = tag.toLowerCase();
      if (!ALLOWED.has(name)) return "";
      if (full.startsWith("</")) return `</${name}>`;
      if (name === "a") {
        const m = attrs.match(/href\s*=\s*("([^"]*)"|'([^']*)')/i);
        const href = (m?.[2] ?? m?.[3] ?? "").trim();
        if (/^(https?:|mailto:|\/)/i.test(href)) return `<a href="${href.replace(/"/g, "&quot;")}" target="_blank" rel="noopener noreferrer">`;
        return "<a>";
      }
      return `<${name}>`;
    });
  return cleaned;
}

/** True when the HTML has no visible text (Quill leaves "<p><br></p>" when empty). */
export const isRichTextEmpty = (html: string) => stripHtml(html).length === 0;
