import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "../db/client";
import { membershipPlans, subscriptions, user as userTable } from "../db/schema";
import { env } from "../env";
import { sendNotificationEmail } from "../lib/email";
import { logger } from "../lib/logger";
import { DAY_MS, formatGymDate } from "../lib/time";
import { createNotification } from "../modules/notifications/service";

const REMINDER_WINDOW_DAYS = 3;

/** Active memberships ending within 3 days get one reminder per period. Returns how many were sent. */
export async function sendRenewalReminders(): Promise<number> {
  const now = new Date();
  const soon = new Date(now.getTime() + REMINDER_WINDOW_DAYS * DAY_MS);

  const rows = await db
    .select({
      id: subscriptions.id,
      userId: subscriptions.userId,
      periodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      planName: membershipPlans.name,
      email: userTable.email,
      name: userTable.name,
    })
    .from(subscriptions)
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .innerJoin(userTable, eq(subscriptions.userId, userTable.id))
    .where(
      and(
        eq(subscriptions.status, "active"),
        gt(subscriptions.currentPeriodEnd, now),
        lt(subscriptions.currentPeriodEnd, soon),
      ),
    );

  let sent = 0;
  for (const row of rows) {
    if (!row.periodEnd) continue;
    const endText = formatGymDate(row.periodEnd);

    const title = row.cancelAtPeriodEnd ? "Your membership ends soon" : "Time to renew your membership";
    const body = row.cancelAtPeriodEnd
      ? `Your ${row.planName} plan ends on ${endText}. Changed your mind? You can keep your plan from your billing page.`
      : `Your ${row.planName} plan ends on ${endText}. Renew now to keep booking classes.`;

    const created = await createNotification({
      userId: row.userId,
      type: "renewal_reminder",
      title,
      body,
      // One reminder per subscription per period
      dedupeKey: `renewal:${row.id}:${row.periodEnd.toISOString().slice(0, 10)}`,
    });

    if (created) {
      sent += 1;
      await sendNotificationEmail({
        to: row.email,
        name: row.name,
        subject: title,
        heading: title,
        message: body.charAt(0).toLowerCase() + body.slice(1),
        cta: { label: "Open billing", url: `${env.FRONTEND_URL}/app/billing` },
      });
    }
  }

  logger.info(`sendRenewalReminders: ${sent} sent`);
  return sent;
}
