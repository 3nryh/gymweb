import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Spinner } from "../../components/ui/Spinner";
import { MuscleMap } from "../../components/visuals/MuscleMap";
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
    return <ErrorState title="Could not load classes" onRetry={() => classes.refetch()} />;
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
  const [showMap, setShowMap] = useState(false);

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

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={tabClass(tab === "schedule")} onClick={() => setTab("schedule")}>
          Schedule
        </button>
        <button type="button" className={tabClass(tab === "catalogue")} onClick={() => setTab("catalogue")}>
          All classes
        </button>
        <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setShowMap((v) => !v)}>
          {showMap ? "Hide body map" : "Filter by body map"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <aside className={cn(showMap ? "block" : "hidden", "lg:block")}>
          <Card title="Train a muscle" description="Tap the body to see classes that work it">
            <MuscleMap
              selected={filters.muscle ?? null}
              onSelect={(id) => setFilters((f) => ({ ...f, muscle: id ?? undefined }))}
              showChips={false}
            />
          </Card>
        </aside>

        <div className="min-w-0 space-y-5">
          <ClassFilters value={filters} onChange={setFilters} />
          {tab === "schedule" ? (
            <ScheduleView filters={filters} />
          ) : (
            <Catalogue filters={filters} onClear={() => setFilters({})} />
          )}
        </div>
      </div>
    </div>
  );
}
