import { Link } from "@tanstack/react-router";
import { Badge, type BadgeTone } from "../../components/ui/Badge";
import type { ClassItem } from "../../hooks/useClasses";
import { formatWeekdayDateTime } from "../../lib/format";
/* eslint-disable @typescript-eslint/no-explicit-any -- API data types are loosely typed from TanStack Query; explicit any for map callbacks */
import { muscleLabel } from "../../lib/muscles";

export const difficultyTone: Record<string, BadgeTone> = {
  beginner: "success",
  intermediate: "info",
  advanced: "danger",
};

export function ClassCard({ item }: { item: ClassItem }) {
  return (
    <Link
      to="/app/classes/$classId"
      params={{ classId: item.id }}
      className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-500 hover:shadow"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">{item.name}</h3>
        <Badge tone={difficultyTone[item.difficulty] ?? "neutral"}>{item.difficulty}</Badge>
      </div>

      {item.trainerName && <p className="mt-1 text-sm text-slate-600">with {item.trainerName}</p>}
      {item.description && (
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.description}</p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {item.muscleGroups.map((m: any) => (
          <span key={m} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
            {muscleLabel(m)}
          </span>
        ))}
      </div>

      <p className="mt-4 text-sm text-slate-500">
        {item.nextSessionAt ? `Next: ${formatWeekdayDateTime(item.nextSessionAt)}` : "No upcoming sessions"}
      </p>
    </Link>
  );
}
