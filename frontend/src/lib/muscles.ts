/** The muscle vocabulary used by classes, exercises and (Day 9) the muscle map. */
export const MUSCLE_GROUPS = [
  { id: "chest", label: "Chest" },
  { id: "shoulders", label: "Shoulders" },
  { id: "biceps", label: "Biceps" },
  { id: "triceps", label: "Triceps" },
  { id: "forearms", label: "Forearms" },
  { id: "abs", label: "Abs" },
  { id: "obliques", label: "Obliques" },
  { id: "traps", label: "Traps" },
  { id: "lats", label: "Lats" },
  { id: "lower_back", label: "Lower back" },
  { id: "glutes", label: "Glutes" },
  { id: "quads", label: "Quads" },
  { id: "hamstrings", label: "Hamstrings" },
  { id: "calves", label: "Calves" },
] as const;

export function muscleLabel(id: string): string {
  return MUSCLE_GROUPS.find((m) => m.id === id)?.label ?? id.replace(/_/g, " ");
}

export type MuscleId = (typeof MUSCLE_GROUPS)[number]["id"];
