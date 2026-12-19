import { useQuery } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap } from "../lib/api";

export type ClassFilters = { muscle?: string; difficulty?: string; trainerId?: string };

export type ClassItem = InferResponseType<typeof api.v1.classes.$get, 200>["data"][number];
export type ClassDetail = InferResponseType<(typeof api.v1.classes)[":id"]["$get"], 200>["data"];
export type SessionItem = InferResponseType<typeof api.v1.sessions.$get, 200>["data"][number];
export type Trainer = InferResponseType<typeof api.v1.trainers.$get, 200>["data"][number];

/** Drops empty filters so they are not sent to the API. */
function clean(filters: ClassFilters): ClassFilters {
  return {
    muscle: filters.muscle || undefined,
    difficulty: filters.difficulty || undefined,
    trainerId: filters.trainerId || undefined,
  };
}

export function useClasses(filters: ClassFilters) {
  return useQuery({
    queryKey: ["classes", clean(filters)],
    queryFn: async () => unwrap<ClassItem[]>(await api.v1.classes.$get({ query: clean(filters) })),
  });
}

export function useClassDetail(id: string | undefined) {
  return useQuery({
    queryKey: ["class", id],
    enabled: !!id,
    queryFn: async () =>
      unwrap<ClassDetail>(await api.v1.classes[":id"].$get({ param: { id: id! } })),
  });
}

/** Sessions between two ISO timestamps, with live availability and the member's own status. */
export function useSessions(range: { from: string; to: string }, filters: ClassFilters) {
  return useQuery({
    queryKey: ["sessions", range, clean(filters)],
    queryFn: async () =>
      unwrap<SessionItem[]>(
        await api.v1.sessions.$get({ query: { from: range.from, to: range.to, ...clean(filters) } }),
      ),
  });
}

export function useTrainers() {
  return useQuery({
    queryKey: ["trainers"],
    staleTime: 10 * 60_000,
    queryFn: async () => unwrap<Trainer[]>(await api.v1.trainers.$get()),
  });
}
