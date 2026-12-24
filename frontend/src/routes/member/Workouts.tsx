import { useState } from "react";
import { Card } from "../../components/ui/Card";
import { MuscleMap } from "../../components/visuals/MuscleMap";
import { ExerciseLibrary } from "../../features/workouts/ExerciseLibrary";
import { LogWorkoutForm } from "../../features/workouts/LogWorkoutForm";
import { WorkoutHistory } from "../../features/workouts/WorkoutHistory";
import { cn } from "../../lib/cn";
import { toast } from "../../store/ui";

type Tab = "history" | "library";

export function Workouts() {
  const [tab, setTab] = useState<Tab>("history");
  const [presetExerciseId, setPresetExerciseId] = useState<string | undefined>();
  const [muscle, setMuscle] = useState("");

  const tabClass = (active: boolean) =>
    cn(
      "flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition",
      active ? "bg-navy-900 text-white" : "bg-white text-navy-900 ring-1 ring-inset ring-navy-900 hover:bg-white",
    );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">Workouts</h2>
        <p className="text-navy-900">Log your sets, browse exercises and see your history.</p>
      </div>

      <div className="space-y-5 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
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
            <div className="space-y-4 md:grid md:grid-cols-[15rem_1fr] md:gap-5 md:items-start">
            <div className="self-start">
              <Card title="Find by muscle" description="Tap the body to filter">
                <MuscleMap selected={muscle || null} onSelect={(id) => setMuscle(id ?? "")} showChips={false} />
              </Card>
            </div>
              <ExerciseLibrary
                muscle={muscle}
                onMuscleChange={setMuscle}
                onPick={(exercise) => {
                  setPresetExerciseId(exercise.id);
                  toast.info(`${exercise.name} selected. Fill in your sets on the left.`);
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

