import { useQuery } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap } from "../lib/api";

export type Plan = InferResponseType<typeof api.v1.plans.$get, 200>["data"][number];

export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: async () => unwrap<Plan[]>(await api.v1.plans.$get()),
    staleTime: 5 * 60_000,
  });
}
