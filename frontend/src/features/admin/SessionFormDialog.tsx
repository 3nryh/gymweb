import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import {
  useCreateSessions,
  useUpdateSession,
  type AdminClass,
  type AdminSession,
} from "../../hooks/useAdmin";
import { errorMessage } from "../../lib/api";
import { toast } from "../../store/ui";

const pad = (n: number) => String(n).padStart(2, "0");

/** Date -> the "YYYY-MM-DDTHH:mm" text a datetime-local input wants, in the device's time zone */
function toLocalInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

type Props = {
  classes: AdminClass[];
  /** Pass a session to edit it, or null to add new ones */
  editing: AdminSession | null;
  onClose: () => void;
};

/** Render this only while open so the form resets each time. */
export function SessionFormDialog({ classes, editing, onClose }: Props) {
  const create = useCreateSessions();
  const update = useUpdateSession();

  const defaultStart = new Date();
  defaultStart.setDate(defaultStart.getDate() + 1);
  defaultStart.setHours(18, 0, 0, 0);

  const editStart = editing ? new Date(editing.startsAt) : null;
  const editMinutes = editing
    ? Math.round((new Date(editing.endsAt).getTime() - new Date(editing.startsAt).getTime()) / 60_000)
    : 60;

  const [classId, setClassId] = useState(editing?.classId ?? classes.find((c) => c.active)?.id ?? "");
  const [start, setStart] = useState(toLocalInput(editStart ?? defaultStart));
  const [minutes, setMinutes] = useState(String(editMinutes));
  const [capacity, setCapacity] = useState(editing ? String(editing.capacity) : "");
  const [repeat, setRepeat] = useState("1");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const saving = create.isPending || update.isPending;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    const next: Record<string, string> = {};
    const startDate = new Date(start);
    const mins = Number(minutes);
    const cap = capacity.trim() === "" ? undefined : Number(capacity);
    const weeks = Number(repeat);

    if (!editing && !classId) next.classId = "Choose a class";
    if (Number.isNaN(startDate.getTime())) next.start = "Choose a start time";
    else if (startDate.getTime() <= Date.now()) next.start = "The start time must be in the future";
    if (!Number.isInteger(mins) || mins < 10 || mins > 480) next.minutes = "Between 10 and 480 minutes";
    if (cap !== undefined && (!Number.isInteger(cap) || cap < 1 || cap > 500)) {
      next.capacity = "A whole number from 1 to 500";
    }
    if (!editing && (!Number.isInteger(weeks) || weeks < 1 || weeks > 12)) {
      next.repeat = "Between 1 and 12 weeks";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const endDate = new Date(startDate.getTime() + mins * 60_000);

    try {
      if (editing) {
        await update.mutateAsync({
          id: editing.id,
          body: { startsAt: startDate.toISOString(), endsAt: endDate.toISOString(), capacity: cap },
        });
        toast.success("Session updated.");
      } else {
        const result = await create.mutateAsync({
          classId,
          startsAt: startDate.toISOString(),
          endsAt: endDate.toISOString(),
          capacity: cap,
          repeatWeeks: weeks,
        });
        toast.success(result.created === 1 ? "Session added." : `${result.created} sessions added.`);
      }
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? "Edit session" : "Add sessions"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="session-form" loading={saving}>
            {editing ? "Save changes" : "Add"}
          </Button>
        </>
      }
    >
      <form id="session-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        {editing ? (
          <p className="text-navy-900">
            <span className="font-medium">{editing.className}</span>
          </p>
        ) : (
          <Select
            label="Class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            error={errors.classId}
          >
            <option value="">Choose a class</option>
            {classes
              .filter((c) => c.active)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </Select>
        )}

        <Input
          label="Starts"
          type="datetime-local"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          error={errors.start}
          hint="Uses your device's time zone"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Length (minutes)"
            type="number"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            error={errors.minutes}
          />
          <Input
            label="Capacity"
            type="number"
            value={capacity}
            placeholder="Class default"
            onChange={(e) => setCapacity(e.target.value)}
            error={errors.capacity}
            hint={editing ? undefined : "Leave empty to use the class default"}
          />
        </div>

        {!editing && (
          <Input
            label="Repeat weekly for (weeks)"
            type="number"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            error={errors.repeat}
            hint="1 = just this one session"
          />
        )}
      </form>
    </Modal>
  );
}

