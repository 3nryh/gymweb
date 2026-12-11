export type ProviderStatus = "succeeded" | "failed" | "pending";

export type InitializeInput = {
  reference: string;
  email: string;
  amountMinor: number;
  currency: string;
  callbackUrl: string;
  metadata?: Record<string, string>;
};

export type InitializeResult = { checkoutUrl: string };

/** What the provider says about a payment right now. amount/currency are checked against our records. */
export type ProviderResult = {
  status: ProviderStatus;
  amountMinor?: number;
  currency?: string;
};

export type WebhookEvent = { type: string; reference: string };

export type WebhookParse =
  | { ok: false } // signature missing or wrong
  | { ok: true; event: WebhookEvent | null }; // event is null for events we ignore

/** Every payment provider (mock, Paystack, later others) implements this. */
export interface PaymentProvider {
  name: "mock" | "paystack";
  initialize(input: InitializeInput): Promise<InitializeResult>;
  verify(reference: string): Promise<ProviderResult>;
  parseWebhook(rawBody: string, signature: string | undefined): WebhookParse;
}
