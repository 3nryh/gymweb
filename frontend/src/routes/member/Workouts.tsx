import { useState } from "react";
import { cn } from "../../lib/cn";
import { ExerciseLibrary } from "../../features/workouts/ExerciseLibrary";
import { LogWorkoutForm } from "../../features/workouts/LogWorkoutForm";
import { WorkoutHistory } from "../../features/workouts/WorkoutHistory";
import { toast } from "../../store/ui";

type Tab = "history" | "library";

export function Workouts() {
  const [tab, setTab] = useState<Tab>("history");
  const [presetExerciseId, setPresetExerciseId] = useState<string | undefined>();

  const tabClass = (active: boolean) =>
    cn(
      "rounded-lg px-4 py-2 text-sm font-semibold transition",
      active ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
    );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Workouts</h2>
        <p className="text-slate-600">Log your sets, browse exercises and see your history.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <LogWorkoutForm presetExerciseId={presetExerciseId} />
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex gap-2">
            <button type="button" className={tabClass(tab === "history")} onClick={() => setTab("history")}>
              My history
            </button>
            <button type="button" className={tabClass(tab === "library")} onClick={() => setTab("library")}>
              Exercise library
            </button>
          </div>

          {tab === "history" ? (
            <WorkoutHistory />
          ) : (
            <ExerciseLibrary
              onPick={(exercise) => {
                setPresetExerciseId(exercise.id);
                toast.info(`${exercise.name} selected. Fill in your sets on the left.`);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
