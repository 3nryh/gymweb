import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { useBookSession, useLeaveWaitlist } from "../../hooks/useBookings";
import type { SessionItem } from "../../hooks/useClasses";
import { errorMessage } from "../../lib/api";
import { toast } from "../../store/ui";
import { CancelBookingDialog, type CancelTarget } from "./CancelBookingDialog";

/** One button that does the right thing for this session: Book, Join waitlist, Cancel or Leave. */
export function BookButton({ session }: { session: SessionItem }) {
  const book = useBookSession();
  const leave = useLeaveWaitlist();
  const [cancelTarget, setCancelTarget] = useState<CancelTarget | null>(null);

  async function onBook() {
    try {
      const result = await book.mutateAsync(session.id);
      if (result.outcome === "booked") {
        toast.success(`You are booked into ${session.className}.`);
      } else {
        toast.info(`The class is full. You are number ${result.waitlistPosition} on the waitlist.`);
      }
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function onLeave() {
    try {
      await leave.mutateAsync(session.id);
      toast.success("You left the waitlist.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (session.myStatus === "booked" && session.myBookingId) {
    const bookingId = session.myBookingId;
    return (
      <div className="flex items-center gap-2">
        <Badge tone="success">Booked</Badge>
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            setCancelTarget({ bookingId, className: session.className, startsAt: session.startsAt })
          }
        >
          Cancel
        </Button>
        <CancelBookingDialog target={cancelTarget} onClose={() => setCancelTarget(null)} />
      </div>
    );
  }

  if (session.myStatus === "waitlisted") {
    return (
      <div className="flex items-center gap-2">
        <Badge tone="warning">Waitlist #{session.myWaitlistPosition}</Badge>
        <Button size="sm" variant="ghost" loading={leave.isPending} onClick={onLeave}>
          Leave
        </Button>
      </div>
    );
  }

  if (session.spotsLeft > 0) {
    return (
      <Button size="sm" loading={book.isPending} onClick={onBook}>
        Book
      </Button>
    );
  }

  return (
    <Button size="sm" variant="secondary" loading={book.isPending} onClick={onBook}>
      Join waitlist
    </Button>
  );
}
