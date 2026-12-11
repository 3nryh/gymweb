import { randomUUID } from "node:crypto";
import { env } from "../../env";
import { logger } from "../logger";
import { mockProvider } from "./mock";
import { paystackProvider } from "./paystack";
import type { PaymentProvider } from "./provider";

if (env.NODE_ENV === "production" && env.PAYMENT_PROVIDER === "mock") {
  logger.warn("PAYMENT_PROVIDER=mock in production: anyone can mark their own payment as paid.");
}

export function getProviderByName(name: string): PaymentProvider {
  return name === "paystack" ? paystackProvider : mockProvider;
}

/** The provider used for NEW payments (chosen by PAYMENT_PROVIDER). */
export function getPaymentProvider(): PaymentProvider {
  return getProviderByName(env.PAYMENT_PROVIDER);
}

/** Paystack allows letters, digits, "-", "." and "=" in references (no underscores). */
export function newReference(): string {
  return `gym-${randomUUID()}`;
}

export { paystackProvider };
export type { PaymentProvider } from "./provider";
