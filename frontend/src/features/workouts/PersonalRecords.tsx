import { Link } from "@tanstack/react-router";
import { Button, buttonStyles } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { usePersonalRecords } from "../../hooks/useWorkouts";
import { formatDayKey, formatKg } from "../../lib/format";
import { muscleLabel } from "../../lib/muscles";

export function PersonalRecords() {
  const records = usePersonalRecords();

  if (records.isLoading) {
    return (
      <div className="flex justify-center py-10 text-slate-500">
        <Spinner />
      </div>
    );
  }

  if (records.isError || !records.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load your records"
        action={<Button onClick={() => records.refetch()}>Try again</Button>}
      />
    );
  }

  if (records.data.length === 0) {
    return (
      <EmptyState
        icon="🏆"
        title="No records yet"
        description="Log a workout and your best lifts show up here."
        action={
          <Link to="/app/workouts" className={buttonStyles("primary")}>
            Log a workout
          </Link>
        }
      />
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {records.data.map((r) => (
        <li key={r.exerciseId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-slate-900">{r.exerciseName}</p>
            <span aria-hidden="true">🏆</span>
          </div>

          {r.usesWeight ? (
            <>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                {formatKg(r.bestWeightKg)}
                <span className="ml-1 text-base font-medium text-slate-500">× {r.bestWeightReps}</span>
              </p>
              <p className="text-xs text-slate-500">Heaviest set, {formatDayKey(r.bestWeightOn)}</p>
              <p className="mt-2 text-sm text-slate-600">
                Estimated 1-rep max: <strong>{formatKg(r.estimatedOneRepMaxKg)}</strong>
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                {r.bestReps}
                <span className="ml-1 text-base font-medium text-slate-500">reps</span>
              </p>
              <p className="text-xs text-slate-500">Best set, {formatDayKey(r.bestRepsOn)}</p>
            </>
          )}

          <p className="mt-2 text-xs text-slate-500">
            Logged {r.timesLogged} {r.timesLogged === 1 ? "time" : "times"}
            {r.muscleGroups.length > 0 && ` · ${r.muscleGroups.map(muscleLabel).join(", ")}`}
          </p>
        </li>
      ))}
    </ul>
  );
}
