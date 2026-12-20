import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { ClassFormDialog } from "../../features/admin/ClassFormDialog";
import { useAdminClasses, type AdminClass } from "../../hooks/useAdmin";
import { muscleLabel } from "../../lib/muscles";

export function AdminClasses() {
  const classes = useAdminClasses();
  const [dialog, setDialog] = useState<{ editing: AdminClass | null } | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Classes</h2>
          <p className="text-slate-600">
            The kinds of class you offer. Add dates on the Sessions page.
          </p>
        </div>
        <Button onClick={() => setDialog({ editing: null })}>New class</Button>
      </div>

      {classes.isLoading ? (
        <div className="flex justify-center py-12 text-slate-500">
          <Spinner />
        </div>
      ) : classes.isError || !classes.data ? (
        <EmptyState
          icon="⚠️"
          title="Could not load classes"
          action={<Button onClick={() => classes.refetch()}>Try again</Button>}
        />
      ) : classes.data.length === 0 ? (
        <EmptyState
          icon="🏋️"
          title="No classes yet"
          action={<Button onClick={() => setDialog({ editing: null })}>Create the first class</Button>}
        />
      ) : (
        <Table>
          <THead>
            <Tr>
              <Th>Class</Th>
              <Th>Trainer</Th>
              <Th>Level</Th>
              <Th>Works</Th>
              <Th>Capacity</Th>
              <Th>Upcoming</Th>
              <Th />
            </Tr>
          </THead>
          <TBody>
            {classes.data.map((c) => (
              <Tr key={c.id}>
                <Td>
                  <p className="font-medium text-slate-900">{c.name}</p>
                  {!c.active && <Badge tone="warning">Hidden from members</Badge>}
                </Td>
                <Td>{c.trainerName ?? <span className="text-slate-400">None</span>}</Td>
                <Td className="capitalize">{c.difficulty}</Td>
                <Td className="max-w-56">
                  <span className="text-xs text-slate-600">
                    {c.muscleGroups.map(muscleLabel).join(", ") || "-"}
                  </span>
                </Td>
                <Td>{c.defaultCapacity}</Td>
                <Td>{c.upcomingSessions}</Td>
                <Td className="text-right">
                  <Button size="sm" variant="secondary" onClick={() => setDialog({ editing: c })}>
                    Edit
                  </Button>
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      )}

      {dialog && <ClassFormDialog editing={dialog.editing} onClose={() => setDialog(null)} />}
    </div>
  );
}
