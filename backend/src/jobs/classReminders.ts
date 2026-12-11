import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "../db/client";
import { bookings, classes, classSessions, user as userTable } from "../db/schema";
import { env } from "../env";
import { sendNotificationEmail } from "../lib/email";
import { logger } from "../lib/logger";
import { DAY_MS, formatGymDateTime } from "../lib/time";
import { createNotification } from "../modules/notifications/service";

/** Confirmed bookings for classes starting in the next 24 hours get one reminder each. */
export async function sendClassReminders(): Promise<number> {
  const now = new Date();
  const in24h = new Date(now.getTime() + DAY_MS);

  const rows = await db
    .select({
      bookingId: bookings.id,
      userId: bookings.userId,
      startsAt: classSessions.startsAt,
      className: classes.name,
      email: userTable.email,
      name: userTable.name,
    })
    .from(bookings)
    .innerJoin(classSessions, eq(bookings.sessionId, classSessions.id))
    .innerJoin(classes, eq(classSessions.classId, classes.id))
    .innerJoin(userTable, eq(bookings.userId, userTable.id))
    .where(
      and(
        eq(bookings.status, "confirmed"),
        eq(classSessions.status, "scheduled"),
        gt(classSessions.startsAt, now),
        lt(classSessions.startsAt, in24h),
      ),
    );

  let sent = 0;
  for (const row of rows) {
    const when = formatGymDateTime(row.startsAt);
    const title = `Reminder: ${row.className}`;
    const body = `${row.className} starts ${when}. See you there!`;

    const created = await createNotification({
      userId: row.userId,
      type: "class_reminder",
      title,
      body,
      dedupeKey: `class-reminder:${row.bookingId}`,
    });

    if (created) {
      sent += 1;
      await sendNotificationEmail({
        to: row.email,
        name: row.name,
        subject: title,
        heading: title,
        message: `${row.className} starts ${when}. See you there!`,
        cta: { label: "Open my account", url: `${env.FRONTEND_URL}/app` },
      });
    }
  }

  logger.info(`sendClassReminders: ${sent} sent`);
  return sent;
}
