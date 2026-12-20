/* eslint-disable @typescript-eslint/no-explicit-any -- API data types are loosely typed from TanStack Query; explicit any for map callbacks */
import { Link, useParams } from "@tanstack/react-router";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { BookButton } from "../../features/bookings/BookButton";
import { SpotsBadge } from "../../features/bookings/SpotsBadge";
import { difficultyTone } from "../../features/classes/ClassCard";
import { useClassDetail } from "../../hooks/useClasses";
import { formatTime, formatWeekdayDateTime } from "../../lib/format";
import { muscleLabel } from "../../lib/muscles";

export function ClassDetail() {
  const { classId } = useParams({ strict: false }) as { classId?: string };
  const detail = useClassDetail(classId);

  if (detail.isLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <EmptyState
        icon="🔍"
        title="Class not found"
        description="It may have been removed."
        action={
          <Link to="/app/classes" className={buttonStyles("primary")}>
            Back to classes
          </Link>
        }
      />
    );
  }

  const c = detail.data;

  return (
    <div className="space-y-6">
      <Link to="/app/classes" className="text-sm font-medium text-brand-700 hover:underline">
        &larr; All classes
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">{c.name}</h2>
          <Badge tone={difficultyTone[c.difficulty] ?? "neutral"}>{c.difficulty}</Badge>
        </div>
        {c.description && <p className="mt-2 max-w-2xl text-slate-600">{c.description}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {c.muscleGroups.map((m: any) => (
            <span key={m} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
              {muscleLabel(m)}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h3 className="text-base font-semibold text-slate-900">Upcoming sessions</h3>
          {c.sessions.length === 0 ? (
            <EmptyState icon="🗓️" title="No upcoming sessions" description="Check back soon." />
          ) : (
            <ul className="space-y-3">
              {c.sessions.map((s: any) => (
                <li
                  key={s.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{formatWeekdayDateTime(s.startsAt)}</p>
                    <p className="text-sm text-slate-500">
                      {formatTime(s.startsAt)} to {formatTime(s.endsAt)}
                    </p>
                    <div className="mt-2">
                      <SpotsBadge session={s} />
                    </div>
                  </div>
                  <BookButton session={s} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <Card title="Your trainer">
          {c.trainerName ? (
            <div className="space-y-2 text-sm">
              <p className="text-lg font-semibold text-slate-900">{c.trainerName}</p>
              {c.trainerBio && <p className="text-slate-600">{c.trainerBio}</p>}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(c.trainerSpecialties ?? []).map((sp: any) => (
                  <Badge key={sp}>{sp}</Badge>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">To be announced.</p>
          )}
          <Button variant="ghost" size="sm" className="mt-4" disabled>
            Capacity: {c.defaultCapacity}
          </Button>
        </Card>
      </div>
    </div>
  );
}
