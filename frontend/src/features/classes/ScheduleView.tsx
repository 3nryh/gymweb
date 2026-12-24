import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { BookButton } from "../bookings/BookButton";
import { SpotsBadge } from "../bookings/SpotsBadge";
import { useSessions, type ClassFilters, type SessionItem } from "../../hooks/useClasses";
import { cn } from "../../lib/cn";
import { formatTime } from "../../lib/format";
import { difficultyTone } from "./ClassCard";

const DAYS_SHOWN = 14;

/** "2026-12-14" in the browser's own time zone */
const dayKey = (date: Date) => date.toLocaleDateString("en-CA");

export function ScheduleView({ filters }: { filters: ClassFilters }) {
  // The two-week window is fixed for the lifetime of the page
  const { range, days } = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + DAYS_SHOWN);

    const list = Array.from({ length: DAYS_SHOWN }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
    return { range: { from: now.toISOString(), to: end.toISOString() }, days: list };
  }, []);

  const sessions = useSessions(range, filters);
  const [picked, setPicked] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, SessionItem[]>();
    for (const s of sessions.data ?? []) {
      const key = dayKey(new Date(s.startsAt));
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return map;
  }, [sessions.data]);

  const firstWithClasses = days.find((d) => byDay.has(dayKey(d)));
  const selected = picked ?? (firstWithClasses ? dayKey(firstWithClasses) : dayKey(days[0]!));
  const todays = byDay.get(selected) ?? [];

  if (sessions.isLoading) {
    return (
      <div className="flex justify-center py-16 text-navy-900">
        <Spinner />
      </div>
    );
  }

  if (sessions.isError) {
    return (
      <EmptyState
        icon="âš ï¸"
        title="Could not load the schedule"
        description="The server may be waking up. Give it a moment and try again."
        action={<Button onClick={() => sessions.refetch()}>Try again</Button>}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {days.map((d) => {
          const key = dayKey(d);
          const count = byDay.get(key)?.length ?? 0;
          const isSelected = key === selected;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setPicked(key)}
              className={cn(
                "flex w-16 shrink-0 flex-col items-center rounded-xl border px-2 py-2 text-center transition",
                isSelected
                  ? "border-gold-500 bg-gold-500 text-navy-900"
                  : "border-gold-500 bg-white text-navy-900 hover:border-gold-500",
                count === 0 && !isSelected && "opacity-60",
              )}
            >
              <span className="text-xs uppercase">
                {d.toLocaleDateString("en-GB", { weekday: "short" })}
              </span>
              <span className="text-lg font-bold">{d.getDate()}</span>
              <span className="text-xs">{count === 0 ? "-" : `${count} ${count === 1 ? "class" : "classes"}`}</span>
            </button>
          );
        })}
      </div>

      {todays.length === 0 ? (
        <EmptyState
          icon="ðŸ-“ï¸"
          title="No classes on this day"
          description={
            filters.muscle || filters.difficulty || filters.trainerId
              ? "Try another day or clear your filters."
              : "Try another day."
          }
        />
      ) : (
        <ul className="space-y-3">
          {todays.map((s) => (
            <li
              key={s.id}
              className="flex flex-col gap-3 rounded-xl border border-gold-500 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <div className="w-20 shrink-0 text-sm">
                  <p className="font-semibold text-navy-900">{formatTime(s.startsAt)}</p>
                  <p className="text-navy-900">to {formatTime(s.endsAt)}</p>
                </div>
                <div>
                  <Link
                    to="/app/classes/$classId"
                    params={{ classId: s.classId }}
                    className="font-semibold text-navy-900 hover:underline"
                  >
                    {s.className}
                  </Link>
                  <p className="text-sm text-navy-900">
                    {s.trainerName ? `with ${s.trainerName}` : "Trainer to be announced"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone={difficultyTone[s.difficulty] ?? "neutral"}>{s.difficulty}</Badge>
                    <SpotsBadge session={s} />
                  </div>
                </div>
              </div>
              <div className="sm:text-right">
                <BookButton session={s} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


