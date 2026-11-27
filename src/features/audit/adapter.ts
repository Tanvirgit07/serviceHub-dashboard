import type { AuditCategory, AuditLog } from "@/data/auditData";
import type { ApiAuditCategory, ApiAuditLog } from "./api";

const CATEGORY: Record<ApiAuditCategory, AuditCategory> = {
  USER: "User", BUSINESS: "Business", SERVICE: "Service", ORDER: "Order", FINANCE: "Finance", SETTINGS: "Settings", AUTH: "Auth", OTHER: "Other",
};

/** "Mozilla/5.0 (X11; Linux x86_64) … Chrome/120" → "Chrome · Linux". Good enough for a table cell. */
export const deviceFromUserAgent = (ua: string | null): string => {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /curl|node|undici/i.test(ua) ? "API client" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS" : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} · ${os}` : browser;
};

const HREF: Record<string, string> = { Customer: "/customers", Provider: "/providers" };

export const toAuditLog = (l: ApiAuditLog): AuditLog => ({
  id: l.id,
  actorId: l.actorId ?? "",
  actor: l.actorName,
  action: l.summary,
  category: CATEGORY[l.category],
  entityType: l.entityType,
  entityId: l.entityId ?? "",
  entityLabel: l.entityLabel ?? l.entityType,
  entityHref: l.entityId && HREF[l.entityType] ? `${HREF[l.entityType]}/${l.entityId}` : undefined,
  ip: l.ip ?? "—",
  device: deviceFromUserAgent(l.userAgent),
  timestamp: l.createdAt,
  // before/after are only returned by the detail endpoint
  before: null,
  after: null,
});
