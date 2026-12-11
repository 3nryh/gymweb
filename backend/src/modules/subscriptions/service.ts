import { and, desc, eq, inArray, lt } from "drizzle-orm";
import { db } from "../../db/client";
import { membershipPlans, subscriptions } from "../../db/schema";
import { ConflictError, NotFoundError } from "../../lib/errors";
import { DAY_MS } from "../../lib/time";
import { createCheckout } from "../payments/service";

type Buyer = { id: string; email: string };

/** A member can pay for the next period once their plan is within this many days of ending. */
export const RENEWAL_WINDOW_DAYS = 7;

/**
 * The member's live subscription (active or past_due), or null.
 * Expiry is applied lazily here ("check on read"): anything past its end date becomes "expired".
 * The scheduled job also expires memberships and sends the notification.
 */
export async function getCurrentSubscription(userId: string) {
  const now = new Date();

  await db
    .update(subscriptions)
    .set({ status: "expired", updatedAt: now })
    .where(
      and(
        eq(subscriptions.userId, userId),
        inArray(subscriptions.status, ["active", "past_due"]),
        lt(subscriptions.currentPeriodEnd, now),
      ),
    );

  const [row] = await db
    .select({
      id: subscriptions.id,
      status: subscriptions.status,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      plan: {
        id: membershipPlans.id,
        name: membershipPlans.name,
        priceMinor: membershipPlans.priceMinor,
        currency: membershipPlans.currency,
        intervalDays: membershipPlans.intervalDays,
        classLimitPerMonth: membershipPlans.classLimitPerMonth,
      },
    })
    .from(subscriptions)
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .where(
      and(eq(subscriptions.userId, userId), inArray(subscriptions.status, ["active", "past_due"])),
    )
    .orderBy(desc(subscriptions.createdAt))
    .limit(1);

  if (!row) return null;

  const msLeft = row.currentPeriodEnd ? row.currentPeriodEnd.getTime() - now.getTime() : 0;
  const daysLeft = Math.max(0, Math.ceil(msLeft / DAY_MS));
  const canRenew = row.status === "past_due" || daysLeft <= RENEWAL_WINDOW_DAYS;

  return { ...row, daysLeft, canRenew };
}

/** Subscribe, or switch plan. Creates a pending subscription + payment and returns the checkout URL. */
async function startCheckout(buyer: Buyer, planId: string) {
  const [plan] = await db
    .select()
    .from(membershipPlans)
    .where(and(eq(membershipPlans.id, planId), eq(membershipPlans.active, true)))
    .limit(1);
  if (!plan) throw new NotFoundError("Plan not found");

  const current = await getCurrentSubscription(buyer.id);
  if (current && current.plan.id === plan.id) {
    throw new ConflictError("You are already on this plan. Use Renew to pay for the next period.");
  }

  // Reuse an unpaid subscription for the same plan (e.g. the user clicked twice)
  const [pending] = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, buyer.id),
        eq(subscriptions.planId, plan.id),
        eq(subscriptions.status, "pending"),
      ),
    )
    .limit(1);

  const sub =
    pending ??
    (
      await db
        .insert(subscriptions)
        .values({ userId: buyer.id, planId: plan.id, status: "pending" })
        .returning()
    )[0];
  if (!sub) throw new Error("Could not create subscription");

  const checkout = await createCheckout({
    userId: buyer.id,
    email: buyer.email,
    subscriptionId: sub.id,
    amountMinor: plan.priceMinor,
    currency: plan.currency,
    planName: plan.name,
  });

  return { subscriptionId: sub.id, ...checkout };
}

export function subscribe(buyer: Buyer, planId: string) {
  return startCheckout(buyer, planId);
}

export async function changePlan(buyer: Buyer, subscriptionId: string, planId: string) {
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.id, subscriptionId), eq(subscriptions.userId, buyer.id)))
    .limit(1);

  if (!sub) throw new NotFoundError("Subscription not found");
  if (sub.status !== "active") throw new ConflictError("Only an active membership can be changed");
  if (sub.planId === planId) throw new ConflictError("You are already on this plan");

  return startCheckout(buyer, planId);
}

/**
 * Pay for the next period of the SAME plan. The payment is attached to the existing subscription,
 * and when it succeeds the end date moves forward from the current end date.
 */
export async function renewSubscription(buyer: Buyer, subscriptionId: string) {
  const [row] = await db
    .select({ sub: subscriptions, plan: membershipPlans })
    .from(subscriptions)
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .where(and(eq(subscriptions.id, subscriptionId), eq(subscriptions.userId, buyer.id)))
    .limit(1);

  if (!row) throw new NotFoundError("Subscription not found");
  if (!["active", "past_due"].includes(row.sub.status)) {
    throw new ConflictError("Only a live membership can be renewed. Please choose a plan instead.");
  }
  if (!row.plan.active) throw new ConflictError("This plan is no longer available");

  if (row.sub.status === "active" && row.sub.currentPeriodEnd) {
    const daysLeft = Math.ceil((row.sub.currentPeriodEnd.getTime() - Date.now()) / DAY_MS);
    if (daysLeft > RENEWAL_WINDOW_DAYS) {
      throw new ConflictError(
        `You can renew once your plan is within ${RENEWAL_WINDOW_DAYS} days of ending.`,
      );
    }
  }

  return createCheckout({
    userId: buyer.id,
    email: buyer.email,
    subscriptionId: row.sub.id,
    amountMinor: row.plan.priceMinor,
    currency: row.plan.currency,
    planName: row.plan.name,
  });
}

async function loadOwned(userId: string, subscriptionId: string) {
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.id, subscriptionId), eq(subscriptions.userId, userId)))
    .limit(1);
  if (!sub) throw new NotFoundError("Subscription not found");
  return sub;
}

const summary = (sub: typeof subscriptions.$inferSelect) => ({
  id: sub.id,
  status: sub.status,
  cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
  currentPeriodEnd: sub.currentPeriodEnd,
});

/** Active: keep access until the period ends, then stop. Pending (never paid): cancel right away. */
export async function cancelSubscription(userId: string, subscriptionId: string) {
  const sub = await loadOwned(userId, subscriptionId);

  if (sub.status === "pending") {
    const [updated] = await db
      .update(subscriptions)
      .set({ status: "canceled", updatedAt: new Date() })
      .where(eq(subscriptions.id, sub.id))
      .returning();
    return summary(updated ?? sub);
  }

  if (sub.status !== "active") throw new ConflictError("This membership cannot be canceled");

  const [updated] = await db
    .update(subscriptions)
    .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
    .where(eq(subscriptions.id, sub.id))
    .returning();
  return summary(updated ?? sub);
}

/** Undo a scheduled cancellation. */
export async function resumeSubscription(userId: string, subscriptionId: string) {
  const sub = await loadOwned(userId, subscriptionId);
  if (sub.status !== "active" || !sub.cancelAtPeriodEnd) {
    throw new ConflictError("There is no scheduled cancellation to undo");
  }

  const [updated] = await db
    .update(subscriptions)
    .set({ cancelAtPeriodEnd: false, updatedAt: new Date() })
    .where(eq(subscriptions.id, sub.id))
    .returning();
  return summary(updated ?? sub);
}
