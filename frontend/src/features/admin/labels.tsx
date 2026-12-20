import { Badge, type BadgeTone } from "../../components/ui/Badge";

const tones: Record<string, BadgeTone> = {
  // subscriptions
  active: "success",
  pending: "warning",
  past_due: "warning",
  canceled: "neutral",
  expired: "neutral",
  // payments
  succeeded: "success",
  failed: "danger",
  // sessions
  scheduled: "success",
  // members
  suspended: "danger",
  // messages
  new: "info",
  read: "neutral",
  resolved: "success",
};

const labels: Record<string, string> = {
  past_due: "Payment due",
  succeeded: "Paid",
};

export function StatusBadge({ status }: { status: string }) {
  const text = labels[status] ?? status.replace(/_/g, " ");
  return <Badge tone={tones[status] ?? "neutral"}>{text.charAt(0).toUpperCase() + text.slice(1)}</Badge>;
}

const actionLabels: Record<string, string> = {
  "member.suspend": "Suspended a member",
  "member.reactivate": "Reactivated a member",
  "member.role_change": "Changed a member's role",
  "subscription.cancel": "Canceled a membership",
  "subscription.extend": "Extended a membership",
  "class.create": "Created a class",
  "class.update": "Updated a class",
  "session.create": "Added sessions",
  "session.update": "Updated a session",
  "session.cancel": "Canceled a session",
  "message.status": "Updated a message",
  "trainer.create": "Added a trainer",
  "trainer.update": "Updated a trainer",
  "trainer.delete": "Removed a trainer",
  "plan.create": "Created a plan",
  "plan.update": "Updated a plan",
};

export function auditLabel(action: string): string {
  return actionLabels[action] ?? action;
}

/** A short human detail line from the audit row's saved context. */
export function auditDetail(meta: unknown): string {
  if (!meta || typeof meta !== "object") return "";
  const m = meta as Record<string, unknown>;
  const first = m.email ?? m.name ?? m.class;
  return typeof first === "string" ? first : "";
}
