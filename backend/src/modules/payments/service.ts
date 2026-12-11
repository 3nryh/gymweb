import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "../../db/client";
import { membershipPlans, payments, subscriptions } from "../../db/schema";
import { env } from "../../env";
import { ConflictError, ForbiddenError, NotFoundError } from "../../lib/errors";
import { logger } from "../../lib/logger";
import { getPaymentProvider, getProviderByName, newReference } from "../../lib/payments";
import type { ProviderResult } from "../../lib/payments/provider";
import { addDays } from "../../lib/time";

type PaymentRow = typeof payments.$inferSelect;

// What the API shows about a payment (joined with its subscription and plan)
const viewColumns = {
  id: payments.id,
  reference: payments.providerReference,
  status: payments.status,
  provider: payments.provider,
  amountMinor: payments.amountMinor,
  currency: payments.currency,
  createdAt: payments.createdAt,
  subscriptionId: payments.subscriptionId,
  subscriptionStatus: subscriptions.status,
  planId: membershipPlans.id,
  planName: membershipPlans.name,
};

function paymentViewQuery() {
  return db
    .select(viewColumns)
    .from(payments)
    .innerJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id));
}

export async function listPayments(userId: string) {
  return paymentViewQuery().where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt));
}

export async function getPaymentByReference(userId: string, reference: string) {
  const [row] = await paymentViewQuery()
    .where(and(eq(payments.providerReference, reference), eq(payments.userId, userId)))
    .limit(1);
  if (!row) throw new NotFoundError("Payment not found");
  return row;
}

// ---------------------------------------------------------------------------
// Starting a payment
// ---------------------------------------------------------------------------

export type Checkout = { paymentId: string; reference: string; checkoutUrl: string };

/** Creates a pending payment row, then asks the provider for a checkout URL. */
export async function createCheckout(args: {
  userId: string;
  email: string;
  subscriptionId: string;
  amountMinor: number;
  currency: string;
  planName: string;
}): Promise<Checkout> {
  const provider = getPaymentProvider();
  const reference = newReference();

  const [payment] = await db
    .insert(payments)
    .values({
      subscriptionId: args.subscriptionId,
      userId: args.userId,
      amountMinor: args.amountMinor,
      currency: args.currency,
      provider: provider.name,
      providerReference: reference,
      status: "pending",
    })
    .returning();
  if (!payment) throw new Error("Could not create payment");

  try {
    const { checkoutUrl } = await provider.initialize({
      reference,
      email: args.email,
      amountMinor: args.amountMinor,
      currency: args.currency,
      callbackUrl: `${env.FRONTEND_URL}/app/payment/result`,
      metadata: { paymentId: payment.id, plan: args.planName },
    });
    return { paymentId: payment.id, reference, checkoutUrl };
  } catch (err) {
    await db
      .update(payments)
      .set({ status: "failed", updatedAt: new Date() })
      .where(eq(payments.id, payment.id));
    throw err;
  }
}

/** A failed payment can be retried: this creates a NEW payment (new reference) for the same subscription. */
export async function retryPayment(user: { id: string; email: string }, paymentId: string) {
  const [row] = await db
    .select({ payment: payments, sub: subscriptions, plan: membershipPlans })
    .from(payments)
    .innerJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .where(and(eq(payments.id, paymentId), eq(payments.userId, user.id)))
    .limit(1);

  if (!row) throw new NotFoundError("Payment not found");
  if (row.payment.status !== "failed") throw new ConflictError("Only failed payments can be retried");
  if (!["pending", "past_due", "active"].includes(row.sub.status)) {
    throw new ConflictError("This membership can no longer be paid. Please choose a plan again.");
  }
  if (!row.plan.active) throw new ConflictError("This plan is no longer available");

  return createCheckout({
    userId: user.id,
    email: user.email,
    subscriptionId: row.sub.id,
    amountMinor: row.plan.priceMinor,
    currency: row.plan.currency,
    planName: row.plan.name,
  });
}

// ---------------------------------------------------------------------------
// Applying a payment result (the one place that activates subscriptions)
// ---------------------------------------------------------------------------

/**
 * Safe to call any number of times, from the webhook, the return page or the mock buttons.
 * - The payment row is locked, so two calls at once run one after the other.
 * - Only a "pending" payment can change, so a repeat call does nothing (idempotent).
 * - A "success" with the wrong amount or currency is treated as a failure.
 */
export async function applyPaymentResult(
  reference: string,
  result: ProviderResult,
): Promise<PaymentRow | null> {
  return db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.providerReference, reference))
      .for("update");

    if (!payment) return null;
    if (payment.status !== "pending") return payment; // already handled
    if (result.status === "pending") return payment; // nothing final to record

    let outcome: "succeeded" | "failed" = result.status;

    if (outcome === "succeeded") {
      const underpaid = result.amountMinor !== undefined && result.amountMinor < payment.amountMinor;
      const wrongCurrency = result.currency !== undefined && result.currency !== payment.currency;
      if (underpaid || wrongCurrency) {
        logger.error("Payment amount or currency mismatch, marking as failed", {
          reference,
          expected: { amountMinor: payment.amountMinor, currency: payment.currency },
          received: { amountMinor: result.amountMinor, currency: result.currency },
        });
        outcome = "failed";
      }
    }

    const now = new Date();
    const [updated] = await tx
      .update(payments)
      .set({ status: outcome, updatedAt: now })
      .where(eq(payments.id, payment.id))
      .returning();

    const [sub] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, payment.subscriptionId))
      .for("update");
    if (!sub) return updated ?? payment;

    if (outcome === "succeeded") {
      const [plan] = await tx
        .select()
        .from(membershipPlans)
        .where(eq(membershipPlans.id, sub.planId));
      if (!plan) throw new Error(`Plan ${sub.planId} missing for subscription ${sub.id}`);

      // Paying while still active extends from the current end date instead of wasting days.
      const start =
        sub.status === "active" && sub.currentPeriodEnd && sub.currentPeriodEnd > now
          ? sub.currentPeriodEnd
          : now;

      await tx
        .update(subscriptions)
        .set({
          status: "active",
          currentPeriodStart: start,
          currentPeriodEnd: addDays(start, plan.intervalDays),
          cancelAtPeriodEnd: false,
          updatedAt: now,
        })
        .where(eq(subscriptions.id, sub.id));

      // A plan change replaces the old subscription (no proration).
      await tx
        .update(subscriptions)
        .set({ status: "canceled", cancelAtPeriodEnd: false, updatedAt: now })
        .where(
          and(
            eq(subscriptions.userId, sub.userId),
            ne(subscriptions.id, sub.id),
            inArray(subscriptions.status, ["active", "past_due"]),
          ),
        );
    } else if (sub.status === "active") {
      // A failed renewal payment on a live membership
      await tx
        .update(subscriptions)
        .set({ status: "past_due", updatedAt: now })
        .where(eq(subscriptions.id, sub.id));
    }

    return updated ?? payment;
  });
}

// ---------------------------------------------------------------------------
// Entry points used by the routes
// ---------------------------------------------------------------------------

/** Called by the return page. Asks the provider for the truth, applies it, returns the fresh payment. */
export async function verifyPayment(userId: string, reference: string) {
  const owned = await getPaymentByReference(userId, reference);

  if (owned.status === "pending") {
    const provider = getProviderByName(owned.provider);
    const result = await provider.verify(reference);
    await applyPaymentResult(reference, result);
  }
  return getPaymentByReference(userId, reference);
}

/** Mock provider only: the fake checkout page calls this when you press Pay or Fail. */
export async function confirmMockPayment(
  userId: string,
  reference: string,
  outcome: "success" | "fail",
) {
  if (getPaymentProvider().name !== "mock") {
    throw new ForbiddenError("Mock payments are turned off");
  }
  const owned = await getPaymentByReference(userId, reference);
  if (owned.provider !== "mock") throw new ForbiddenError("This is not a mock payment");

  await applyPaymentResult(reference, {
    status: outcome === "success" ? "succeeded" : "failed",
  });
  return getPaymentByReference(userId, reference);
}
