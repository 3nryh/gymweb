import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, pool } from "../db/client";
import { payments, subscriptions } from "../db/schema";
import { paystackProvider } from "../lib/payments";
import { ConflictError } from "../lib/errors";
import {
  applyPaymentResult,
  getPaymentByReference,
  retryPayment,
} from "../modules/payments/service";
import {
  changePlan,
  getCurrentSubscription,
  renewSubscription,
  subscribe,
} from "../modules/subscriptions/service";
import { cleanup, createMembers, createPlan, newRunId } from "./helpers";

const runId = newRunId();
const created = { userIds: [] as string[], planIds: [] as string[] };

let basic: Awaited<ReturnType<typeof createPlan>>;
let premium: Awaited<ReturnType<typeof createPlan>>;

const buyerOf = (id: string) => ({ id, email: `${id}@test.local` });

async function subscriptionRow(id: string) {
  const [row] = await db.select().from(subscriptions).where(eq(subscriptions.id, id));
  return row!;
}

beforeAll(async () => {
  // Plans that the purchase flow is allowed to sell (active), with different prices
  basic = await createPlan(`${runId}-a`, null, { active: true, priceMinor: 100_000 });
  premium = await createPlan(`${runId}-b`, null, { active: true, priceMinor: 250_000 });
  created.planIds.push(basic.id, premium.id);
});

afterAll(async () => {
  await cleanup(created);
  await pool.end();
});

describe("activating a membership", () => {
  it("activates once even when the success is reported five times at the same moment", async () => {
    const [userId] = await createMembers(`${runId}-act`, 1);
    created.userIds.push(userId!);

    const checkout = await subscribe(buyerOf(userId!), basic.id);

    await Promise.all(
      Array.from({ length: 5 }, () => applyPaymentResult(checkout.reference, { status: "succeeded" })),
    );

    const sub = await subscriptionRow(checkout.subscriptionId);
    expect(sub.status).toBe("active");

    const rows = await db.select().from(payments).where(eq(payments.userId, userId!));
    expect(rows).toHaveLength(1);
    expect(rows[0]!.status).toBe("succeeded");

    // Reporting it again later changes nothing
    const endBefore = sub.currentPeriodEnd!.getTime();
    await applyPaymentResult(checkout.reference, { status: "succeeded" });
    const after = await subscriptionRow(checkout.subscriptionId);
    expect(after.currentPeriodEnd!.getTime()).toBe(endBefore);
  });

  it("does not activate when the amount paid is too low", async () => {
    const [userId] = await createMembers(`${runId}-low`, 1);
    created.userIds.push(userId!);

    const checkout = await subscribe(buyerOf(userId!), premium.id);
    await applyPaymentResult(checkout.reference, { status: "succeeded", amountMinor: 1, currency: "NGN" });

    const payment = await getPaymentByReference(userId!, checkout.reference);
    expect(payment.status).toBe("failed");
    expect((await subscriptionRow(checkout.subscriptionId)).status).toBe("pending");
  });

  it("does not activate when the currency is wrong", async () => {
    const [userId] = await createMembers(`${runId}-cur`, 1);
    created.userIds.push(userId!);

    const checkout = await subscribe(buyerOf(userId!), basic.id);
    await applyPaymentResult(checkout.reference, { status: "succeeded", amountMinor: 100_000, currency: "USD" });

    expect((await getPaymentByReference(userId!, checkout.reference)).status).toBe("failed");
    expect((await subscriptionRow(checkout.subscriptionId)).status).toBe("pending");
  });
});

describe("failed payments and retries", () => {
  it("a failed payment can be retried with a new reference and then succeeds", async () => {
    const [userId] = await createMembers(`${runId}-retry`, 1);
    created.userIds.push(userId!);

    const first = await subscribe(buyerOf(userId!), basic.id);
    await applyPaymentResult(first.reference, { status: "failed" });

    const failed = await getPaymentByReference(userId!, first.reference);
    expect(failed.status).toBe("failed");

    const second = await retryPayment(buyerOf(userId!), failed.id);
    expect(second.reference).not.toBe(first.reference);

    await applyPaymentResult(second.reference, { status: "succeeded" });
    expect((await subscriptionRow(first.subscriptionId)).status).toBe("active");
  });

  it("a payment that already succeeded cannot be retried", async () => {
    const [userId] = await createMembers(`${runId}-noretry`, 1);
    created.userIds.push(userId!);

    const checkout = await subscribe(buyerOf(userId!), basic.id);
    await applyPaymentResult(checkout.reference, { status: "succeeded" });
    const paid = await getPaymentByReference(userId!, checkout.reference);

    await expect(retryPayment(buyerOf(userId!), paid.id)).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("changing and renewing plans", () => {
  it("subscribing twice to the same plan is refused", async () => {
    const [userId] = await createMembers(`${runId}-twice`, 1);
    created.userIds.push(userId!);

    const checkout = await subscribe(buyerOf(userId!), basic.id);
    await applyPaymentResult(checkout.reference, { status: "succeeded" });

    await expect(subscribe(buyerOf(userId!), basic.id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("switching plans replaces the old membership once the new one is paid", async () => {
    const [userId] = await createMembers(`${runId}-switch`, 1);
    created.userIds.push(userId!);

    const first = await subscribe(buyerOf(userId!), basic.id);
    await applyPaymentResult(first.reference, { status: "succeeded" });

    const second = await changePlan(buyerOf(userId!), first.subscriptionId, premium.id);
    // Until the new plan is paid, the old one is still the live membership
    expect((await getCurrentSubscription(userId!))?.plan.id).toBe(basic.id);

    await applyPaymentResult(second.reference, { status: "succeeded" });

    expect((await subscriptionRow(first.subscriptionId)).status).toBe("canceled");
    const current = await getCurrentSubscription(userId!);
    expect(current?.plan.id).toBe(premium.id);
    expect(current?.status).toBe("active");
  });

  it("renewing adds a period on top of the days left, without wasting any", async () => {
    const [userId] = await createMembers(`${runId}-renew`, 1);
    created.userIds.push(userId!);

    const first = await subscribe(buyerOf(userId!), basic.id);
    await applyPaymentResult(first.reference, { status: "succeeded" });

    // Pretend the plan has 3 days left, which is inside the renewal window
    const endsSoon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    await db.update(subscriptions).set({ currentPeriodEnd: endsSoon }).where(eq(subscriptions.id, first.subscriptionId));

    const renewal = await renewSubscription(buyerOf(userId!), first.subscriptionId);
    await applyPaymentResult(renewal.reference, { status: "succeeded" });

    const sub = await subscriptionRow(first.subscriptionId);
    const expected = endsSoon.getTime() + 30 * 24 * 60 * 60 * 1000;
    expect(sub.currentPeriodEnd!.getTime()).toBe(expected);
  });

  it("renewing far too early is refused", async () => {
    const [userId] = await createMembers(`${runId}-early`, 1);
    created.userIds.push(userId!);

    const first = await subscribe(buyerOf(userId!), basic.id);
    await applyPaymentResult(first.reference, { status: "succeeded" }); // 30 days left

    await expect(renewSubscription(buyerOf(userId!), first.subscriptionId)).rejects.toBeInstanceOf(ConflictError);
  });
});

// Needs a Paystack key in .env.test (the example file has a dummy one)
describe.skipIf(!process.env.PAYSTACK_SECRET_KEY)("Paystack webhook signature", () => {
  const body = JSON.stringify({ event: "charge.success", data: { reference: "gym-abc123" } });
  const sign = (text: string) =>
    createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!).update(text).digest("hex");

  it("accepts a correctly signed event", () => {
    const result = paystackProvider.parseWebhook(body, sign(body));
    expect(result).toEqual({ ok: true, event: { type: "charge.success", reference: "gym-abc123" } });
  });

  it("rejects a wrong signature", () => {
    expect(paystackProvider.parseWebhook(body, "0".repeat(128))).toEqual({ ok: false });
  });

  it("rejects a missing signature", () => {
    expect(paystackProvider.parseWebhook(body, undefined)).toEqual({ ok: false });
  });

  it("rejects a body that was changed after signing", () => {
    const tampered = body.replace("abc123", "evil999");
    expect(paystackProvider.parseWebhook(tampered, sign(body))).toEqual({ ok: false });
  });

  it("ignores events we do not act on, but still checks the signature", () => {
    const other = JSON.stringify({ event: "transfer.success", data: {} });
    expect(paystackProvider.parseWebhook(other, sign(other))).toEqual({ ok: true, event: null });
  });
});
