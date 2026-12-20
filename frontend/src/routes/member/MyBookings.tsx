/* eslint-disable @typescript-eslint/no-explicit-any -- API data types are loosely typed from TanStack Query; explicit any for map callbacks */
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { CancelBookingDialog, type CancelTarget } from "../../features/bookings/CancelBookingDialog";
import { useLeaveWaitlist, useMyBookings } from "../../hooks/useBookings";
import { errorMessage } from "../../lib/api";
import { formatTime, formatWeekdayDateTime } from "../../lib/format";
import { toast } from "../../store/ui";

export function MyBookings() {
  const bookings = useMyBookings();
  const leave = useLeaveWaitlist();
  const [cancelTarget, setCancelTarget] = useState<CancelTarget | null>(null);

  async function onLeave(sessionId: string) {
    try {
      await leave.mutateAsync(sessionId);
      toast.success("You left the waitlist.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (bookings.isLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }

  if (bookings.isError || !bookings.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load your bookings"
        action={<Button onClick={() => bookings.refetch()}>Try again</Button>}
      />
    );
  }

  const { upcoming, waitlist, past } = bookings.data;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">My bookings</h2>
        <p className="text-slate-600">Your upcoming classes, waitlists and history.</p>
      </div>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">Upcoming</h3>
        {upcoming.length === 0 ? (
          <EmptyState
            icon="🏋️"
            title="No upcoming classes"
            description="Book a class to see it here."
            action={
              <Link to="/app/classes" className={buttonStyles("primary")}>
                Browse classes
              </Link>
            }
          />
        ) : (
          <ul className="space-y-3">
            {upcoming.map((b: any) => (
              <li
                key={b.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    to="/app/classes/$classId"
                    params={{ classId: b.classId }}
                    className="font-semibold text-slate-900 hover:underline"
                  >
                    {b.className}
                  </Link>
                  <p className="text-sm text-slate-600">
                    {formatWeekdayDateTime(b.startsAt)} to {formatTime(b.endsAt)}
                    {b.trainerName ? ` · ${b.trainerName}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone="success">Booked</Badge>
                  {b.canCancel ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setCancelTarget({
                          bookingId: b.id,
                          className: b.className,
                          startsAt: b.startsAt,
                        })
                      }
                    >
                      Cancel
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-500">Cancellation closed</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {waitlist.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Waitlist</h3>
          <ul className="space-y-3">
            {waitlist.map((w) => (
              <li
                key={w.sessionId}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-slate-900">{w.className}</p>
                  <p className="text-sm text-slate-600">{formatWeekdayDateTime(w.startsAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone="warning">Number {w.position} in line</Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={leave.isPending && leave.variables === w.sessionId}
                    onClick={() => onLeave(w.sessionId)}
                  >
                    Leave
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-sm text-slate-500">
            If a spot opens up, the first person in line who is eligible gets it automatically, and
            you will get a notification.
          </p>
        </section>
      )}

      <Card title="Past classes">
        {past.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing here yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {past.map((b: any) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{b.className}</p>
                  <p className="text-xs text-slate-500">{formatWeekdayDateTime(b.startsAt)}</p>
                </div>
                <Badge>Completed</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <CancelBookingDialog target={cancelTarget} onClose={() => setCancelTarget(null)} />
    </div>
  );
}
