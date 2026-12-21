const KEY = "sh_admin_seen_tickets";

export function readSeenTickets(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function markTicketSeen(ticketId: string, lastMessageAt: string) {
  if (typeof window === "undefined" || !ticketId) return;
  try {
    const map = readSeenTickets();
    if (map[ticketId] === lastMessageAt) return;
    map[ticketId] = lastMessageAt;
    localStorage.setItem(KEY, JSON.stringify(map));
    window.dispatchEvent(new Event("sh:ticket-seen"));
  } catch {
    /* ignore */
  }
}

export function isTicketSeen(seenMap: Record<string, string>, ticketId: string, lastMessageAt: string): boolean {
  return seenMap[ticketId] === lastMessageAt;
}
