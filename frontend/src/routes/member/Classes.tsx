import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { ClassCard } from "../../features/classes/ClassCard";
import { ClassFilters } from "../../features/classes/ClassFilters";
import { ScheduleView } from "../../features/classes/ScheduleView";
import { useClasses, type ClassFilters as Filters } from "../../hooks/useClasses";
import { cn } from "../../lib/cn";

type Tab = "schedule" | "catalogue";

function Catalogue({ filters, onClear }: { filters: Filters; onClear: () => void }) {
  const classes = useClasses(filters);

  if (classes.isLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }
  if (classes.isError || !classes.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load classes"
        action={<Button onClick={() => classes.refetch()}>Try again</Button>}
      />
    );
  }
  if (classes.data.length === 0) {
    return (
      <EmptyState
        icon="🔍"
        title="No classes match your filters"
        action={<Button onClick={onClear}>Clear filters</Button>}
      />
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {classes.data.map((c) => (
        <ClassCard key={c.id} item={c} />
      ))}
    </div>
  );
}

export function Classes() {
  const [tab, setTab] = useState<Tab>("schedule");
  const [filters, setFilters] = useState<Filters>({});

  const tabClass = (active: boolean) =>
    cn(
      "rounded-lg px-4 py-2 text-sm font-semibold transition",
      active ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
    );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Classes</h2>
        <p className="text-slate-600">Browse the schedule and book your spot.</p>
      </div>

      <div className="flex gap-2">
        <button type="button" className={tabClass(tab === "schedule")} onClick={() => setTab("schedule")}>
          Schedule
        </button>
        <button type="button" className={tabClass(tab === "catalogue")} onClick={() => setTab("catalogue")}>
          All classes
        </button>
      </div>

      <ClassFilters value={filters} onChange={setFilters} />

      {tab === "schedule" ? (
        <ScheduleView filters={filters} />
      ) : (
        <Catalogue filters={filters} onClear={() => setFilters({})} />
      )}
    </div>
  );
}
