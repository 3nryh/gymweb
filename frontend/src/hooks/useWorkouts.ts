import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap, unwrapPage } from "../lib/api";

export type Exercise = InferResponseType<typeof api.v1.exercises.$get, 200>["data"][number];
export type WorkoutLog = InferResponseType<typeof api.v1.workouts.$get, 200>["data"][number];
export type PersonalRecord = InferResponseType<typeof api.v1.workouts.prs.$get, 200>["data"][number];
export type WorkoutSummary = InferResponseType<typeof api.v1.workouts.summary.$get, 200>["data"];
export type ExerciseProgress = InferResponseType<typeof api.v1.workouts.progress.$get, 200>["data"];
export type LogResult = InferResponseType<typeof api.v1.workouts.$post, 200>["data"];

export const workoutsKey = ["workouts"] as const;

export function useExercises(filters: { muscle?: string; q?: string }) {
  return useQuery({
    queryKey: ["exercises", filters.muscle ?? "", filters.q ?? ""],
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrap<Exercise[]>(
        await api.v1.exercises.$get({
          query: { muscle: filters.muscle || undefined, q: filters.q || undefined },
        }),
      ),
  });
}

export function useWorkoutHistory(page: number) {
  return useQuery({
    queryKey: [...workoutsKey, "history", page],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<WorkoutLog>(
        await api.v1.workouts.$get({ query: { page: String(page), pageSize: "10" } }),
      ),
  });
}

export function usePersonalRecords() {
  return useQuery({
    queryKey: [...workoutsKey, "prs"],
    queryFn: async () => unwrap<PersonalRecord[]>(await api.v1.workouts.prs.$get()),
  });
}

export function useWorkoutSummary() {
  return useQuery({
    queryKey: [...workoutsKey, "summary"],
    queryFn: async () => unwrap<WorkoutSummary>(await api.v1.workouts.summary.$get()),
  });
}

export function useExerciseProgress(exerciseId: string | undefined) {
  return useQuery({
    queryKey: [...workoutsKey, "progress", exerciseId],
    enabled: !!exerciseId,
    queryFn: async () =>
      unwrap<ExerciseProgress>(
        await api.v1.workouts.progress.$get({ query: { exerciseId: exerciseId! } }),
      ),
  });
}

export function useLogWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      exerciseId: string;
      loggedOn: string;
      sets: number;
      reps: number;
      weightKg: number;
    }) => unwrap<LogResult>(await api.v1.workouts.$post({ json: body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workoutsKey }),
  });
}

export function useDeleteWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap<{ deleted: true }>(await api.v1.workouts[":id"].$delete({ param: { id } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workoutsKey }),
  });
}
