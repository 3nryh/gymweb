import { useMemo, useState } from "react";
import { ProgressChart } from "../../components/charts/ProgressChart";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Select } from "../../components/ui/Select";
import { Spinner } from "../../components/ui/Spinner";
import { StatCard } from "../../features/admin/StatCard";
import { PersonalRecords } from "../../features/workouts/PersonalRecords";
import { useCheckInSummary } from "../../hooks/useCheckins";
import {
  useExerciseProgress,
  usePersonalRecords,
  useWorkoutSummary,
} from "../../hooks/useWorkouts";
import { formatDayKey } from "../../lib/format";

type Metric = "weight" | "e1rm" | "volume";

export function Progress() {
  const summary = useWorkoutSummary();
  const checkIns = useCheckInSummary();
  const records = usePersonalRecords();

  const [pickedExercise, setPickedExercise] = useState<string>("");
  const [metric, setMetric] = useState<Metric>("weight");

  // Default to the exercise trained most recently
  const exerciseId = pickedExercise || records.data?.[0]?.exerciseId;
  const progress = useExerciseProgress(exerciseId);

  const chart = useMemo(() => {
    if (!progress.data) return null;
    const { points, usesWeight } = progress.data;

    if (!usesWeight) {
      return {
        title: "Best reps in a set",
        unit: "reps",
        data: points.map((p) => ({ label: formatDayKey(p.date), value: p.bestReps })),
      };
    }
    if (metric === "e1rm") {
      return {
        title: "Estimated 1-rep max",
        unit: "kg",
        data: points.map((p) => ({ label: formatDayKey(p.date), value: p.estimatedOneRepMaxKg })),
      };
    }
    if (metric === "volume") {
      return {
        title: "Training volume (sets Ã- reps Ã- kg)",
        unit: "kg",
        data: points.map((p) => ({ label: formatDayKey(p.date), value: p.volumeKg })),
      };
    }
    return {
      title: "Heaviest weight",
      unit: "kg",
      data: points.map((p) => ({ label: formatDayKey(p.date), value: p.bestWeightKg })),
    };
  }, [progress.data, metric]);

  const s = summary.data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">Progress</h2>
        <p className="text-navy-900">See how your training adds up over time.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Workout streak" value={s ? `${s.workoutStreak} days` : "-"} hint="Days in a row with a logged workout" />
        <StatCard label="Days trained" value={s ? String(s.daysTrained30) : "-"} hint="In the last 30 days" />
        <StatCard
          label="Exercises tracked"
          value={s ? String(s.exercisesTracked) : "-"}
          hint={s ? `${s.totalLogs} entries logged` : undefined}
        />
        <StatCard
          label="Gym visit streak"
          value={checkIns.data ? `${checkIns.data.currentStreak} days` : "-"}
          hint="Days in a row you checked in"
        />
      </div>

      <Card title="Weekly training volume" description="Total sets Ã- reps Ã- kg per week, last 12 weeks">
        {summary.isLoading ? (
          <div className="flex justify-center py-10 text-navy-900">
            <Spinner />
          </div>
        ) : s && s.weeklyVolume.some((w) => w.volumeKg > 0) ? (
          <ProgressChart
            kind="bar"
            unit="kg"
            color="#0F172A"
            data={s.weeklyVolume.map((w) => ({ label: formatDayKey(w.weekStart), value: w.volumeKg }))}
          />
        ) : (
          <EmptyState icon="ðŸ“Š" title="No training volume yet" description="Log some weighted sets to see your weekly volume." />
        )}
      </Card>

      <Card title="Exercise progress" description="Pick an exercise to see how it has improved">
        {records.isLoading ? (
          <div className="flex justify-center py-10 text-navy-900">
            <Spinner />
          </div>
        ) : !records.data || records.data.length === 0 ? (
          <EmptyState icon="ðŸ“ˆ" title="Nothing to chart yet" description="Log a few workouts and your progress shows up here." />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Exercise"
                value={exerciseId ?? ""}
                onChange={(e) => setPickedExercise(e.target.value)}
              >
                {records.data.map((r) => (
                  <option key={r.exerciseId} value={r.exerciseId}>
                    {r.exerciseName}
                  </option>
                ))}
              </Select>
              {progress.data?.usesWeight && (
                <Select label="Show" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
                  <option value="weight">Heaviest weight</option>
                  <option value="e1rm">Estimated 1-rep max</option>
                  <option value="volume">Training volume</option>
                </Select>
              )}
            </div>

            {progress.isLoading ? (
              <div className="flex justify-center py-10 text-navy-900">
                <Spinner />
              </div>
            ) : chart && chart.data.length > 0 ? (
              <div>
                <p className="mb-2 text-sm font-medium text-navy-900">{chart.title}</p>
                <ProgressChart data={chart.data} unit={chart.unit} />
                {chart.data.length === 1 && (
                  <p className="mt-2 text-xs text-navy-900">
                    One training day so far. Log this exercise again to see a trend.
                  </p>
                )}
              </div>
            ) : (
              <EmptyState icon="ðŸ“ˆ" title="No data for this exercise in the last year" />
            )}
          </div>
        )}
      </Card>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-navy-900">Personal records</h3>
        <PersonalRecords />
      </section>
    </div>
  );
}

