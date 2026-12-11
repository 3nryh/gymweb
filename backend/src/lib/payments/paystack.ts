import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../env";
import { AppError } from "../errors";
import { logger } from "../logger";
import type { PaymentProvider, ProviderResult } from "./provider";

const BASE_URL = "https://api.paystack.co";

type PaystackBody = { status?: boolean; message?: string; data?: Record<string, unknown> };

function secretKey(): string {
  if (!env.PAYSTACK_SECRET_KEY) {
    throw new AppError(503, "PAYMENTS_UNAVAILABLE", "Card payments are not configured");
  }
  return env.PAYSTACK_SECRET_KEY;
}

// Paystack rejects reserved demo domains such as member@gym.test. In dev/test only,
// hand Paystack a deliverable-looking address so seeded accounts can reach checkout.
function checkoutEmail(email: string): string {
  const isTestMode = env.NODE_ENV !== "production" || env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_");
  if (!isTestMode) return email;
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const reserved =
    domain.endsWith(".test") ||
    domain.endsWith(".local") ||
    domain === "example.com" ||
    domain === "example.org" ||
    domain === "example.net" ||
    domain === "localhost";
  return reserved ? `${local}@gmail.com` : email;
}

async function paystackFetch(
  path: string,
  init: { method: "GET" | "POST"; body?: unknown },
): Promise<{ status: number; body: PaystackBody | null }> {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${secretKey()}`,
        "Content-Type": "application/json",
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => null)) as PaystackBody | null;
    return { status: res.status, body };
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("Paystack request failed", err);
    throw new AppError(
      502,
      "PAYMENT_PROVIDER_ERROR",
      "Could not reach the payment provider. Please try again.",
    );
  }
}

export const paystackProvider: PaymentProvider = {
  name: "paystack",

  async initialize({ reference, email, amountMinor, currency, callbackUrl, metadata }) {
    const { status, body } = await paystackFetch("/transaction/initialize", {
      method: "POST",
      body:       {
        email: checkoutEmail(email),
        amount: amountMinor, // Paystack expects the smallest unit (kobo), same as our storage
        currency,
        reference,
        callback_url: callbackUrl,
        metadata,
      },
    });

    const url = body?.data?.authorization_url;
    if (status >= 400 || !body?.status || typeof url !== "string") {
      logger.error("Paystack initialize rejected", { status, message: body?.message });
      throw new AppError(
        502,
        "PAYMENT_PROVIDER_ERROR",
        body?.message || "The payment provider rejected the request.",
      );
    }
    return { checkoutUrl: url };
  },

  async verify(reference): Promise<ProviderResult> {
    const { status, body } = await paystackFetch(
      `/transaction/verify/${encodeURIComponent(reference)}`,
      { method: "GET" },
    );

    // The customer never reached checkout, so Paystack has no record yet: still pending.
    if (status === 404) return { status: "pending" };

    if (status >= 400 || !body?.status || !body.data) {
      logger.error("Paystack verify failed", { status, message: body?.message });
      throw new AppError(
        502,
        "PAYMENT_PROVIDER_ERROR",
        "Could not confirm the payment with the provider. Please try again.",
      );
    }

    const data = body.data;
    const amountMinor = typeof data.amount === "number" ? data.amount : undefined;
    const currency = typeof data.currency === "string" ? data.currency : undefined;

    switch (data.status) {
      case "success":
        return { status: "succeeded", amountMinor, currency };
      case "failed":
      case "reversed":
        return { status: "failed", amountMinor, currency };
      default:
        // abandoned, ongoing, pending, processing, queued: not final yet
        return { status: "pending", amountMinor, currency };
    }
  },

  parseWebhook(rawBody, signature) {
    if (!signature || !env.PAYSTACK_SECRET_KEY) return { ok: false };

    // Paystack signs the RAW body with HMAC-SHA512 using the secret key (hex digest).
    const expected = createHmac("sha512", env.PAYSTACK_SECRET_KEY).update(rawBody).digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false };

    let payload: { event?: string; data?: { reference?: string } };
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return { ok: true, event: null };
    }

    if (payload.event !== "charge.success" || !payload.data?.reference) {
      return { ok: true, event: null };
    }
    return { ok: true, event: { type: payload.event, reference: payload.data.reference } };
  },
};
