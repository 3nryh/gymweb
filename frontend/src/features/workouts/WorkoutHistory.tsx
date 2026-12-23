import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { ConfirmDialog } from "../admin/ConfirmDialog";
import { Pager } from "../admin/Pager";
import { useDeleteWorkout, useWorkoutHistory, type WorkoutLog } from "../../hooks/useWorkouts";
import { errorMessage } from "../../lib/api";
import { formatDayKey, formatKg } from "../../lib/format";
import { toast } from "../../store/ui";

export function WorkoutHistory() {
  const [page, setPage] = useState(1);
  const history = useWorkoutHistory(page);
  const remove = useDeleteWorkout();
  const [toDelete, setToDelete] = useState<WorkoutLog | null>(null);

  async function onDelete() {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success("Entry removed.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setToDelete(null);
    }
  }

  if (history.isLoading) {
    return (
      <div className="flex justify-center py-10 text-navy-900">
        <Spinner />
      </div>
    );
  }

  if (history.isError || !history.data) {
    return (
      <EmptyState
        icon="âš ï¸"
        title="Could not load your workouts"
        action={<Button onClick={() => history.refetch()}>Try again</Button>}
      />
    );
  }

  const { data: rows, meta } = history.data;

  if (rows.length === 0) {
    return (
      <EmptyState
        icon="ðŸ‹ï¸"
        title="No workouts logged yet"
        description="Log your first exercise with the form and it will show up here."
      />
    );
  }

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-gold-500 rounded-xl border border-gold-500 bg-white">
        {rows.map((w) => (
          <li key={w.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p className="font-medium text-navy-900">{w.exerciseName}</p>
              <p className="text-navy-900">
                {w.sets} Ã- {w.reps}
                {w.weightKg > 0 ? ` @ ${formatKg(w.weightKg)}` : " (bodyweight)"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-navy-900">{formatDayKey(w.loggedOn)}</span>
              <Button size="sm" variant="ghost" onClick={() => setToDelete(w)}>
                Remove
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={onDelete}
        loading={remove.isPending}
        danger
        title="Remove this entry?"
        confirmLabel="Remove"
      >
        {toDelete && (
          <p>
            {toDelete.exerciseName}, {toDelete.sets} Ã- {toDelete.reps} on {formatDayKey(toDelete.loggedOn)}.
            Your records and charts update.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

