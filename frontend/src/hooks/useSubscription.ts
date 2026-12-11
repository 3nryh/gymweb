import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap } from "../lib/api";

export type Subscription = NonNullable<
  InferResponseType<typeof api.v1.subscriptions.current.$get, 200>["data"]
>;
export type Checkout = InferResponseType<typeof api.v1.subscriptions.$post, 200>["data"];
export type CheckoutLink = { paymentId: string; reference: string; checkoutUrl: string };

export const subscriptionKey = ["subscription", "current"] as const;

/** The member's live subscription, or null. Pass enabled=false for guests. */
export function useSubscription(enabled = true) {
  return useQuery({
    queryKey: subscriptionKey,
    enabled,
    queryFn: async () => unwrap<Subscription | null>(await api.v1.subscriptions.current.$get()),
  });
}

/** First subscription: returns a checkout URL to send the user to. */
export function useStartCheckout() {
  return useMutation({
    mutationFn: async (planId: string) =>
      unwrap<Checkout>(await api.v1.subscriptions.$post({ json: { planId } })),
  });
}

/** Switch plan: also returns a checkout URL (the new plan replaces the old one once paid). */
export function useChangePlan() {
  return useMutation({
    mutationFn: async (input: { subscriptionId: string; planId: string }) =>
      unwrap<Checkout>(
        await api.v1.subscriptions[":id"].upgrade.$post({
          param: { id: input.subscriptionId },
          json: { planId: input.planId },
        }),
      ),
  });
}

/** Pay for the next period of the same plan. Returns a checkout URL. */
export function useRenewSubscription() {
  return useMutation({
    mutationFn: async (subscriptionId: string) =>
      unwrap<CheckoutLink>(
        await api.v1.subscriptions[":id"].renew.$post({ param: { id: subscriptionId } }),
      ),
  });
}

export function useCancelSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (subscriptionId: string) =>
      unwrap<unknown>(await api.v1.subscriptions[":id"].cancel.$post({ param: { id: subscriptionId } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: subscriptionKey }),
  });
}

export function useResumeSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (subscriptionId: string) =>
      unwrap<unknown>(await api.v1.subscriptions[":id"].resume.$post({ param: { id: subscriptionId } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: subscriptionKey }),
  });
}
