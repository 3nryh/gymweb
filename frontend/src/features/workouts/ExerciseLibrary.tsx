import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Spinner } from "../../components/ui/Spinner";
import { useDebounce } from "../../hooks/useDebounce";
import { useExercises, type Exercise } from "../../hooks/useWorkouts";
import { MUSCLE_GROUPS, muscleLabel } from "../../lib/muscles";

type Props = {
  onPick: (exercise: Exercise) => void;
  /** The chosen muscle ("" for all). The page owns it so the body map can change it too. */
  muscle: string;
  onMuscleChange: (muscle: string) => void;
};

export function ExerciseLibrary({ onPick, muscle, onMuscleChange }: Props) {
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const q = useDebounce(search);
  const exercises = useExercises({ muscle, q });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Search"
          placeholder="e.g. squat"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select label="Muscle group" value={muscle} onChange={(e) => onMuscleChange(e.target.value)}>
          <option value="">All</option>
          {MUSCLE_GROUPS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </Select>
      </div>

      {exercises.isLoading ? (
        <div className="flex justify-center py-10 text-slate-500">
          <Spinner />
        </div>
      ) : exercises.isError || !exercises.data ? (
        <ErrorState title="Could not load exercises" onRetry={() => exercises.refetch()} />
      ) : exercises.data.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No exercises match"
          description="Try a different search or muscle group."
          action={
            muscle || search ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  onMuscleChange("");
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-2">
          {exercises.data.map((ex) => {
            const open = openId === ex.id;
            return (
              <li key={ex.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{ex.name}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- muscleGroups items are strings, typed loosely by API response */}
                      {ex.muscleGroups.map((m: any) => (
                        <span key={m} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                          {muscleLabel(m)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setOpenId(open ? null : ex.id)}>
                      {open ? "Hide how-to" : "How to"}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => onPick(ex)}>
                      Log this
                    </Button>
                  </div>
                </div>
                {open && ex.instructions && <p className="mt-3 text-sm text-slate-600">{ex.instructions}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
