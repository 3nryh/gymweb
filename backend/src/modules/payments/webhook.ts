import { Hono } from "hono";
import { logger } from "../../lib/logger";
import { paystackProvider } from "../../lib/payments";
import { applyPaymentResult } from "./service";

/**
 * POST /webhooks/paystack
 * 1. Check the signature on the RAW body (so we know Paystack sent it).
 * 2. Do not trust the payload: ask Paystack's verify API for the real status.
 * 3. Apply the result. Safe to receive the same event many times.
 */
export const webhookRoutes = new Hono().post("/paystack", async (c) => {
  const rawBody = await c.req.text();
  const parsed = paystackProvider.parseWebhook(rawBody, c.req.header("x-paystack-signature"));

  if (!parsed.ok) {
    return c.json({ error: { code: "INVALID_SIGNATURE", message: "Invalid signature" } }, 401);
  }

  if (parsed.event) {
    try {
      const verified = await paystackProvider.verify(parsed.event.reference);
      await applyPaymentResult(parsed.event.reference, verified);
    } catch (err) {
      logger.error("Webhook processing failed", err);
      // A non-2xx response makes Paystack retry later
      return c.json({ received: false }, 500);
    }
  }

  return c.json({ received: true });
});
