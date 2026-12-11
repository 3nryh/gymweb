import { useMutation, useQuery } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap } from "../lib/api";

export type Payment = InferResponseType<
  (typeof api.v1.payments.reference)[":reference"]["$get"],
  200
>["data"];

export function usePayment(reference: string | undefined) {
  return useQuery({
    queryKey: ["payment", reference],
    enabled: !!reference,
    queryFn: async () =>
      unwrap<Payment>(
        await api.v1.payments.reference[":reference"].$get({ param: { reference: reference! } }),
      ),
  });
}

/** Asks the API to check with the provider and update the payment. Safe to call repeatedly. */
export async function verifyPayment(reference: string): Promise<Payment> {
  return unwrap<Payment>(await api.v1.payments.verify.$post({ json: { reference } }));
}

export type RetryCheckout = { paymentId: string; reference: string; checkoutUrl: string };

/** Failed payment -> new checkout URL */
export function useRetryPayment() {
  return useMutation({
    mutationFn: async (paymentId: string) =>
      unwrap<RetryCheckout>(await api.v1.payments[":id"].retry.$post({ param: { id: paymentId } })),
  });
}

/** Mock provider only */
export function useConfirmMockPayment() {
  return useMutation({
    mutationFn: async (input: { reference: string; outcome: "success" | "fail" }) =>
      unwrap<Payment>(
        await api.v1.payments.mock[":reference"].confirm.$post({
          param: { reference: input.reference },
          json: { outcome: input.outcome },
        }),
      ),
  });
}
