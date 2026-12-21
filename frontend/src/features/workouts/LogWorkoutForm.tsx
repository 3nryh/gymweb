import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { useExercises, useLogWorkout } from "../../hooks/useWorkouts";
import { errorMessage } from "../../lib/api";
import { celebrate, toast } from "../../store/ui";

/** Today's date as "YYYY-MM-DD" in the browser's own time zone */
const todayLocal = () => new Date().toLocaleDateString("en-CA");

type Props = {
  /** Set by the exercise library's "Log this" button */
  presetExerciseId?: string;
};

export function LogWorkoutForm({ presetExerciseId }: Props) {
  const exercises = useExercises({});
  const log = useLogWorkout();

  const [exerciseId, setExerciseId] = useState(presetExerciseId ?? "");
  const [date, setDate] = useState(todayLocal());
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("10");
  const [weight, setWeight] = useState("0");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (presetExerciseId) setExerciseId(presetExerciseId);
  }, [presetExerciseId]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    const next: Record<string, string> = {};
    const setsN = Number(sets);
    const repsN = Number(reps);
    const weightN = Number(weight);

    if (!exerciseId) next.exercise = "Choose an exercise";
    if (!date) next.date = "Choose a date";
    if (!Number.isInteger(setsN) || setsN < 1 || setsN > 50) next.sets = "1 to 50";
    if (!Number.isInteger(repsN) || repsN < 1 || repsN > 500) next.reps = "1 to 500";
    if (Number.isNaN(weightN) || weightN < 0 || weightN > 1000) next.weight = "0 to 1000";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      const result = await log.mutateAsync({
        exerciseId,
        loggedOn: date,
        sets: setsN,
        reps: repsN,
        weightKg: weightN,
      });

      if (result.isPersonalRecord) {
        celebrate("🏆", "New personal record!", result.exerciseName);
      } else if (result.isFirstTime) {
        toast.success(`First ${result.exerciseName} logged. Your starting point is set.`);
      } else {
        toast.success("Workout logged.");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <Card title="Log a workout" description="Record one exercise at a time.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Select
          label="Exercise"
          value={exerciseId}
          onChange={(e) => setExerciseId(e.target.value)}
          error={errors.exercise}
        >
          <option value="">Choose an exercise</option>
          {exercises.data?.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name}
            </option>
          ))}
        </Select>

        <Input
          label="Date"
          type="date"
          max={todayLocal()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          error={errors.date}
        />

        <div className="grid grid-cols-3 gap-3">
          <Input
            label="Sets"
            type="number"
            inputMode="numeric"
            value={sets}
            onChange={(e) => setSets(e.target.value)}
            error={errors.sets}
          />
          <Input
            label="Reps"
            type="number"
            inputMode="numeric"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            error={errors.reps}
          />
          <Input
            label="Weight (kg)"
            type="number"
            inputMode="decimal"
            step="0.5"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            error={errors.weight}
          />
        </div>
        <p className="text-xs text-slate-500">Enter 0 weight for bodyweight exercises like push-ups.</p>

        <Button type="submit" loading={log.isPending} className="w-full">
          Log workout
        </Button>
      </form>
    </Card>
  );
}
