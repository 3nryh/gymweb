import { env } from "../../env";
import type { PaymentProvider } from "./provider";

/**
 * Fake provider for development and demos. "Checkout" is a page in our own frontend with
 * Pay / Fail buttons, which call POST /v1/payments/mock/:reference/confirm.
 */
export const mockProvider: PaymentProvider = {
  name: "mock",

  async initialize({ reference }) {
    return {
      checkoutUrl: `${env.FRONTEND_URL}/app/checkout/mock?reference=${encodeURIComponent(reference)}`,
    };
  },

  // The mock has no outside system to ask, so the stored status is the truth.
  async verify() {
    return { status: "pending" };
  },

  parseWebhook() {
    return { ok: false };
  },
};
