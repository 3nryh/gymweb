import { Button } from "../../components/ui/Button";
import { useTrainers, type ClassFilters as Filters } from "../../hooks/useClasses";
import { MUSCLE_GROUPS } from "../../lib/muscles";

type Props = { value: Filters; onChange: (next: Filters) => void };

const selectClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-2 focus:outline-brand-500";

export function ClassFilters({ value, onChange }: Props) {
  const trainers = useTrainers();
  const active = !!(value.muscle || value.difficulty || value.trainerId);

  return (
    <div className="grid gap-3 sm:grid-cols-4">
      <label className="text-sm text-slate-700">
        <span className="mb-1 block font-medium">Muscle group</span>
        <select
          className={selectClass}
          value={value.muscle ?? ""}
          onChange={(e) => onChange({ ...value, muscle: e.target.value || undefined })}
        >
          <option value="">All</option>
          {MUSCLE_GROUPS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </label>

      <label className="text-sm text-slate-700">
        <span className="mb-1 block font-medium">Level</span>
        <select
          className={selectClass}
          value={value.difficulty ?? ""}
          onChange={(e) => onChange({ ...value, difficulty: e.target.value || undefined })}
        >
          <option value="">All levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </label>

      <label className="text-sm text-slate-700">
        <span className="mb-1 block font-medium">Trainer</span>
        <select
          className={selectClass}
          value={value.trainerId ?? ""}
          onChange={(e) => onChange({ ...value, trainerId: e.target.value || undefined })}
        >
          <option value="">Anyone</option>
          {trainers.data?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-end">
        <Button variant="ghost" disabled={!active} onClick={() => onChange({})}>
          Clear filters
        </Button>
      </div>
    </div>
  );
}
