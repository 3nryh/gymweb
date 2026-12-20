/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map callbacks need explicit any */
import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { db } from "../db/client";
import { membershipPlans, subscriptions, user as userTable } from "../db/schema";
import { env } from "../env";
import { sendNotificationEmail } from "../lib/email";
import { logger } from "../lib/logger";
import { DAY_MS } from "../lib/time";
import { createNotification } from "../modules/notifications/service";

/**
 * Memberships whose paid period has ended become "expired", and the member is told once.
 * Looks back 30 days so that memberships already marked expired while the member was browsing
 * (check-on-read) still get their notification. Returns how many were newly expired.
 */
export async function expireSubscriptions(): Promise<number> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - 30 * DAY_MS);

  const due = await db
    .select({
      id: subscriptions.id,
      userId: subscriptions.userId,
      status: subscriptions.status,
      planName: membershipPlans.name,
      email: userTable.email,
      name: userTable.name,
    })
    .from(subscriptions)
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .innerJoin(userTable, eq(subscriptions.userId, userTable.id))
    .where(
      and(
        inArray(subscriptions.status, ["active", "past_due", "expired"]),
        lt(subscriptions.currentPeriodEnd, now),
        gt(subscriptions.currentPeriodEnd, windowStart),
      ),
    );

  if (due.length === 0) return 0;

  const toExpire = due.filter((d: any) => d.status !== "expired").map((d: any) => d.id);
  if (toExpire.length > 0) {
    await db
      .update(subscriptions)
      .set({ status: "expired", updatedAt: now })
      .where(inArray(subscriptions.id, toExpire));
  }

  // Do not tell someone their plan expired if they already have another live one
  const userIds: string[] = [...new Set<string>(due.map((d: any) => d.userId as string))];
  const live = await db
    .select({ userId: subscriptions.userId })
    .from(subscriptions)
    .where(
      and(inArray(subscriptions.userId, userIds), inArray(subscriptions.status, ["active", "past_due"])),
    );
  const hasLivePlan = new Set(live.map((l: any) => l.userId));

  for (const d of due) {
    if (hasLivePlan.has(d.userId)) continue;

    const created = await createNotification({
      userId: d.userId,
      type: "subscription_expired",
      title: "Your membership has expired",
      body: `Your ${d.planName} plan has ended. Choose a plan to keep booking classes.`,
      dedupeKey: `sub-expired:${d.id}`,
    });

    if (created) {
      await sendNotificationEmail({
        to: d.email,
        name: d.name,
        subject: "Your membership has expired",
        heading: "Your membership has expired",
        message: `your ${d.planName} plan has ended. Choose a plan to keep booking classes.`,
        cta: { label: "Choose a plan", url: `${env.FRONTEND_URL}/app/plans` },
      });
    }
  }

  logger.info(`expireSubscriptions: ${toExpire.length} newly expired`);
  return toExpire.length;
}
