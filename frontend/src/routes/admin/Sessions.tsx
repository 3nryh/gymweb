import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Select } from "../../components/ui/Select";
import { Spinner } from "../../components/ui/Spinner";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { ConfirmDialog } from "../../features/admin/ConfirmDialog";
import { SessionFormDialog } from "../../features/admin/SessionFormDialog";
import { StatusBadge } from "../../features/admin/labels";
import {
  useAdminClasses,
  useAdminSessions,
  useCancelSession,
  type AdminSession,
} from "../../hooks/useAdmin";
import { errorMessage } from "../../lib/api";
import { formatTime, formatWeekdayDateTime } from "../../lib/format";
import { toast } from "../../store/ui";

export function AdminSessions() {
  const [classId, setClassId] = useState("");
  const classes = useAdminClasses();
  const sessions = useAdminSessions({ classId });
  const cancel = useCancelSession();

  const [dialog, setDialog] = useState<{ editing: AdminSession | null } | null>(null);
  const [toCancel, setToCancel] = useState<AdminSession | null>(null);

  async function onCancelSession() {
    if (!toCancel) return;
    try {
      const result = await cancel.mutateAsync(toCancel.id);
      toast.success(
        `Session canceled. ${result.bookingsCanceled} booking(s) canceled and members notified.`,
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setToCancel(null);
    }
  }

  const now = Date.now();
  const rows = sessions.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-navy-900">Sessions</h2>
          <p className="text-navy-900">Dates and times for each class: from 2 days ago to 30 days ahead.</p>
        </div>
        <Button onClick={() => setDialog({ editing: null })} disabled={!classes.data?.length}>
          Add sessions
        </Button>
      </div>

      <div className="max-w-xs">
        <Select label="Class" value={classId} onChange={(e) => setClassId(e.target.value)}>
          <option value="">All classes</option>
          {classes.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      {sessions.isLoading ? (
        <div className="flex justify-center py-12 text-navy-900">
          <Spinner />
        </div>
      ) : sessions.isError ? (
        <EmptyState
          icon="âš ï¸"
          title="Could not load sessions"
          action={<Button onClick={() => sessions.refetch()}>Try again</Button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="ðŸ-“ï¸"
          title="No sessions in this period"
          description="Add sessions so members can book."
        />
      ) : (
        <Table>
          <THead>
            <Tr>
              <Th>When</Th>
              <Th>Class</Th>
              <Th>Booked</Th>
              <Th>Waitlist</Th>
              <Th>Status</Th>
              <Th />
            </Tr>
          </THead>
          <TBody>
            {rows.map((s) => {
              const isPast = new Date(s.startsAt).getTime() <= now;
              const editable = s.status === "scheduled" && !isPast;
              return (
                <Tr key={s.id}>
                  <Td className="whitespace-nowrap">
                    <p className="font-medium text-navy-900">{formatWeekdayDateTime(s.startsAt)}</p>
                    <p className="text-xs text-navy-900">to {formatTime(s.endsAt)}</p>
                  </Td>
                  <Td>
                    <p>{s.className}</p>
                    <p className="text-xs text-navy-900">{s.trainerName ?? "No trainer"}</p>
                  </Td>
                  <Td>
                    {s.bookedCount} / {s.capacity}
                  </Td>
                  <Td>{s.waitlistCount}</Td>
                  <Td>
                    {isPast && s.status === "scheduled" ? (
                      <Badge>Held</Badge>
                    ) : (
                      <StatusBadge status={s.status} />
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-right">
                    {editable && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="secondary" onClick={() => setDialog({ editing: s })}>
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setToCancel(s)}>
                          Cancel session
                        </Button>
                      </div>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </TBody>
        </Table>
      )}

      {dialog && classes.data && (
        <SessionFormDialog classes={classes.data} editing={dialog.editing} onClose={() => setDialog(null)} />
      )}

      <ConfirmDialog
        open={!!toCancel}
        onClose={() => setToCancel(null)}
        onConfirm={onCancelSession}
        loading={cancel.isPending}
        danger
        title="Cancel this session?"
        confirmLabel="Cancel session"
      >
        {toCancel && (
          <p>
            {toCancel.className} on {formatWeekdayDateTime(toCancel.startsAt)}. All {toCancel.bookedCount}{" "}
            booking(s) will be canceled, the waitlist cleared, and everyone affected is notified. This
            cannot be undone.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

