import { Badge } from "../../components/ui/Badge";
import type { SessionItem } from "../../hooks/useClasses";

export function SpotsBadge({
  session,
}: {
  session: Pick<SessionItem, "spotsLeft" | "capacity" | "waitlistCount">;
}) {
  if (session.spotsLeft === 0) {
    return (
      <Badge tone="danger">
        Full{session.waitlistCount > 0 ? ` · ${session.waitlistCount} waiting` : ""}
      </Badge>
    );
  }
  if (session.spotsLeft <= 3) {
    return (
      <Badge tone="warning">
        {session.spotsLeft} {session.spotsLeft === 1 ? "spot" : "spots"} left
      </Badge>
    );
  }
  return <Badge tone="neutral">{session.spotsLeft} spots left</Badge>;
}
