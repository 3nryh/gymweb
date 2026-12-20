import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import {
  useAdminTrainers,
  useCreateClass,
  useUpdateClass,
  type AdminClass,
  type ClassBody,
} from "../../hooks/useAdmin";
import { errorMessage } from "../../lib/api";
import { MUSCLE_GROUPS, type MuscleId } from "../../lib/muscles";
import { toast } from "../../store/ui";

type Props = {
  /** Pass a class to edit it, or null to create a new one */
  editing: AdminClass | null;
  onClose: () => void;
};

/** Render this only while open (`{open && <ClassFormDialog .../>}`) so the form resets each time. */
export function ClassFormDialog({ editing, onClose }: Props) {
  const trainers = useAdminTrainers();
  const create = useCreateClass();
  const update = useUpdateClass();

  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [trainerId, setTrainerId] = useState(editing?.trainerId ?? "");
  const [capacity, setCapacity] = useState(String(editing?.defaultCapacity ?? 20));
  const [difficulty, setDifficulty] = useState<ClassBody["difficulty"]>(
    (editing?.difficulty as ClassBody["difficulty"] | undefined) ?? "beginner",
  );
  const [muscles, setMuscles] = useState<MuscleId[]>((editing?.muscleGroups as MuscleId[] | undefined) ?? []);
  const [active, setActive] = useState(editing?.active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const saving = create.isPending || update.isPending;

  function toggleMuscle(id: MuscleId) {
    setMuscles((current) => (current.includes(id) ? current.filter((m) => m !== id) : [...current, id]));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter a class name";
    const cap = Number(capacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 500) next.capacity = "Enter a whole number from 1 to 500";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body: ClassBody = {
      name: name.trim(),
      description: description.trim() || null,
      trainerId: trainerId || null,
      defaultCapacity: cap,
      muscleGroups: muscles,
      difficulty,
      active,
    };

    try {
      if (editing) await update.mutateAsync({ id: editing.id, body });
      else await create.mutateAsync(body);
      toast.success(editing ? "Class updated." : "Class created.");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={editing ? "Edit class" : "New class"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="class-form" loading={saving}>
            {editing ? "Save changes" : "Create class"}
          </Button>
        </>
      }
    >
      <form id="class-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Select label="Trainer" value={trainerId} onChange={(e) => setTrainerId(e.target.value)}>
            <option value="">No trainer yet</option>
            {trainers.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            label="Level"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ClassBody["difficulty"])}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </Select>
          <Input
            label="Default capacity"
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            error={errors.capacity}
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Muscle groups worked</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MUSCLE_GROUPS.map((m) => (
              <label key={m.id} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={muscles.includes(m.id)}
                  onChange={() => toggleMuscle(m.id)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                {m.label}
              </label>
            ))}
          </div>
        </fieldset>

        {editing && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Show this class to members
          </label>
        )}
      </form>
    </Modal>
  );
}
