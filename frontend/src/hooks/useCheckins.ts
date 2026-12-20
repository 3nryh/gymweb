import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap, unwrapPage } from "../lib/api";

export type CheckInSummary = InferResponseType<typeof api.v1.checkins.summary.$get, 200>["data"];
export type CheckInEntry = InferResponseType<typeof api.v1.checkins.$get, 200>["data"][number];
export type CheckInResult = InferResponseType<typeof api.v1.checkins.$post, 200>["data"];
export type FrontDesk = InferResponseType<(typeof api.v1.admin)["front-desk"]["$get"], 200>["data"];

export const checkinsKey = ["checkins"] as const;

export function useCheckInSummary(enabled = true) {
  return useQuery({
    queryKey: [...checkinsKey, "summary"],
    enabled,
    queryFn: async () => unwrap<CheckInSummary>(await api.v1.checkins.summary.$get()),
  });
}

export function useCheckInHistory(page: number) {
  return useQuery({
    queryKey: [...checkinsKey, "history", page],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<CheckInEntry>(
        await api.v1.checkins.$get({ query: { page: String(page), pageSize: "10" } }),
      ),
  });
}

/** Pass the code from the front-desk QR, or nothing for a plain check-in. */
export function useCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code?: string) =>
      unwrap<CheckInResult>(await api.v1.checkins.$post({ json: { code } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: checkinsKey }),
  });
}

/** Admin: today's QR code for the front desk screen. */
export function useFrontDesk() {
  return useQuery({
    queryKey: ["admin", "front-desk"],
    refetchInterval: 5 * 60_000,
    queryFn: async () => unwrap<FrontDesk>(await api.v1.admin["front-desk"].$get()),
  });
}
