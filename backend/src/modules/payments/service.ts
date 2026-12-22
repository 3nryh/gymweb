import { and, count, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "../../db/client";
import { membershipPlans, payments, subscriptions, user as userTable } from "../../db/schema";
import { env } from "../../env";
import { sendNotificationEmail } from "../../lib/email";
import { ConflictError, ForbiddenError, NotFoundError } from "../../lib/errors";
import { logger } from "../../lib/logger";
import { formatMoney } from "../../lib/money";
import { pageMeta, type Pagination } from "../../lib/pagination";
import { getPaymentProvider, getProviderByName, newReference } from "../../lib/payments";
import type { ProviderResult } from "../../lib/payments/provider";
import { addDays } from "../../lib/time";
import { createNotification } from "../notifications/service";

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

export async function listPayments(userId: string, p: Pagination) {
  const [totalRow] = await db
    .select({ value: count() })
    .from(payments)
    .where(eq(payments.userId, userId));

  const rows = await paymentViewQuery()
    .where(eq(payments.userId, userId))
    .orderBy(desc(payments.createdAt))
    .limit(p.pageSize)
    .offset(p.offset);

  return { rows, meta: pageMeta(totalRow?.value ?? 0, p) };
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
export async function retryPayment(buyer: { id: string; email: string }, paymentId: string) {
  const [row] = await db
    .select({ payment: payments, sub: subscriptions, plan: membershipPlans })
    .from(payments)
    .innerJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .where(and(eq(payments.id, paymentId), eq(payments.userId, buyer.id)))
    .limit(1);

  if (!row) throw new NotFoundError("Payment not found");
  if (row.payment.status !== "failed") throw new ConflictError("Only failed payments can be retried");
  if (!["pending", "past_due", "active"].includes(row.sub.status)) {
    throw new ConflictError("This membership can no longer be paid. Please choose a plan again.");
  }
  if (!row.plan.active) throw new ConflictError("This plan is no longer available");

  return createCheckout({
    userId: buyer.id,
    email: buyer.email,
    subscriptionId: row.sub.id,
    amountMinor: row.plan.priceMinor,
    currency: row.plan.currency,
    planName: row.plan.name,
  });
}

// ---------------------------------------------------------------------------
// Applying a payment result (the one place that activates subscriptions)
// ---------------------------------------------------------------------------

/** In-app notification + email receipt (or failure notice). Never throws. */
async function notifyPaymentOutcome(payment: PaymentRow): Promise<void> {
  if (env.NODE_ENV === "test") return; // keep automated tests free of background writes
  try {
    const [row] = await db
      .select({
        email: userTable.email,
        name: userTable.name,
        planName: membershipPlans.name,
      })
      .from(payments)
      .innerJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
      .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
      .innerJoin(userTable, eq(payments.userId, userTable.id))
      .where(eq(payments.id, payment.id))
      .limit(1);
    if (!row) return;

    const money = formatMoney(payment.amountMinor, payment.currency);
    const ok = payment.status === "succeeded";

    const title = ok ? "Payment received" : "Payment failed";
    const body = ok
      ? `We received ${money} for your ${row.planName} plan. Thank you!`
      : `Your ${money} payment for the ${row.planName} plan did not go through. You can try again from your billing page.`;

    const created = await createNotification({
      userId: payment.userId,
      type: ok ? "payment_succeeded" : "payment_failed",
      title,
      body,
      dedupeKey: `payment:${payment.id}`,
    });

    if (created) {
      await sendNotificationEmail({
        to: row.email,
        name: row.name,
        subject: title,
        heading: title,
        message: body.charAt(0).toLowerCase() + body.slice(1),
        cta: { label: "Open billing", url: `${env.FRONTEND_URL}/app/billing` },
      });
    }
  } catch (err) {
    logger.error("Could not send payment notification", err);
  }
}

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
  let changed = false;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- db.transaction callback param typed any because db is `any` (neon-http has no transactions)
  const payment = await db.transaction(async (tx: any) => {
    const [existing] = await tx
      .select()
      .from(payments)
      .where(eq(payments.providerReference, reference))
      .for("update");

    if (!existing) return null;
    if (existing.status !== "pending") return existing; // already handled
    if (result.status === "pending") return existing; // nothing final to record

    let outcome: "succeeded" | "failed" = result.status;

    if (outcome === "succeeded") {
      const underpaid =
        result.amountMinor !== undefined && result.amountMinor < existing.amountMinor;
      const wrongCurrency = result.currency !== undefined && result.currency !== existing.currency;
      if (underpaid || wrongCurrency) {
        logger.error("Payment amount or currency mismatch, marking as failed", {
          reference,
          expected: { amountMinor: existing.amountMinor, currency: existing.currency },
          received: { amountMinor: result.amountMinor, currency: result.currency },
        });
        outcome = "failed";
      }
    }

    const now = new Date();
    const [updated] = await tx
      .update(payments)
      .set({ status: outcome, updatedAt: now })
      .where(eq(payments.id, existing.id))
      .returning();
    changed = true;

    const [sub] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, existing.subscriptionId))
      .for("update");
    if (!sub) return updated ?? existing;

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

    return updated ?? existing;
  });

  // After the database work is committed: tell the member (does not block or fail the payment)
  if (payment && changed) void notifyPaymentOutcome(payment);

  return payment;
}

// ---------------------------------------------------------------------------
// Entry points used by the routes
// ---------------------------------------------------------------------------

/** Called by the return page. Asks the provider for the truth, applies it, returns the fresh payment. */
export async function verifyPayment(userId: string, reference: string) {
  const owned = await getPaymentByReference(userId, reference);

  if (owned.status === "pending") {
    try {
      const provider = getProviderByName(owned.provider);
      const result = await provider.verify(reference);
      await applyPaymentResult(reference, result);
    } catch (err) {
      // Provider unreachable or rejected: leave the payment pending and tell the member.
      logger.warn(`Provider verify failed for ${reference}`, err);
    }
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
