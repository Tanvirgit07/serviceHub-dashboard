import { Badge } from "@/components/ui/badge";
import { TODAY } from "@/data/adminData";
import type { Dispute, Priority } from "@/data/disputesData";

export function PriorityBadge({ priority }: { priority: Priority }) {
  const v = { LOW: "muted", MEDIUM: "info", HIGH: "warning", URGENT: "danger" } as const;
  return <Badge variant={v[priority]}>{priority[0] + priority.slice(1).toLowerCase()}</Badge>;
}

export function slaState(d: Dispute) {
  const ageH = Math.round((new Date(`${TODAY}T10:00:00Z`).getTime() - new Date(`${d.openedAt}T10:00:00Z`).getTime()) / 3600000);
  const left = d.slaHours - ageH;
  const done = d.status === "RESOLVED" || d.status === "CLOSED";
  return { left, done, overdue: !done && left < 0, label: done ? "Met" : left < 0 ? `Overdue ${Math.abs(left)}h` : `${left}h left` };
}
