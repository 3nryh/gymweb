/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map/tx callbacks need explicit any */
import { and, count, desc, eq, gt, gte, inArray, lt, max, sql } from "drizzle-orm";
import { db } from "../../db/client";
import { checkIns, subscriptions } from "../../db/schema";
import { isValidCheckInCode } from "../../lib/checkinCode";
import { AppError, BadRequestError } from "../../lib/errors";
import { pageMeta, type Pagination } from "../../lib/pagination";
import { currentStreak } from "../../lib/streak";
import { DAY_MS, gymDayKey, gymDayRange } from "../../lib/time";

const CHECK_IN_DAY = sql<string>`to_char(${checkIns.checkedInAt} at time zone 'Africa/Lagos', 'YYYY-MM-DD')`;

/** The days (YYYY-MM-DD, gym time) on which the member checked in, last ~13 months. */
async function checkInDays(userId: string): Promise<string[]> {
  const since = new Date(Date.now() - 400 * DAY_MS);
  const rows = await db
    .select({ day: CHECK_IN_DAY })
    .from(checkIns)
    .where(and(eq(checkIns.userId, userId), gte(checkIns.checkedInAt, since)))
    .groupBy(CHECK_IN_DAY);
  return rows.map((r: any) => r.day);
}

/**
 * Records that the member is at the gym. At most one check-in per day: pressing the button twice
 * returns the first one. Needs a membership that is still running.
 * With a valid QR code the method is "qr", without one it is "manual".
 */
export async function checkIn(userId: string, code?: string) {
  const now = new Date();
  const today = gymDayKey(now);

  if (code !== undefined && !isValidCheckInCode(code, today)) {
    throw new BadRequestError("This QR code is not valid today. Scan the code at the front desk again.");
  }
  const method = code !== undefined ? "qr" : "manual";

  const result = await db.transaction(async (tx: any) => {
    // Two quick taps must not create two check-ins
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`checkin:${userId}`}))`);

    const [live] = await tx
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, userId),
          inArray(subscriptions.status, ["active", "past_due"]),
          gt(subscriptions.currentPeriodEnd, now),
        ),
      )
      .limit(1);
    if (!live) {
      throw new AppError(403, "MEMBERSHIP_REQUIRED", "You need an active membership to check in.");
    }

    const range = gymDayRange(now);
    const [existing] = await tx
      .select({ id: checkIns.id, checkedInAt: checkIns.checkedInAt, method: checkIns.method })
      .from(checkIns)
      .where(
        and(
          eq(checkIns.userId, userId),
          gte(checkIns.checkedInAt, range.start),
          lt(checkIns.checkedInAt, range.end),
        ),
      )
      .limit(1);
    if (existing) return { ...existing, alreadyCheckedIn: true as const };

    const [row] = await tx
      .insert(checkIns)
      .values({ userId, method })
      .returning({ id: checkIns.id, checkedInAt: checkIns.checkedInAt, method: checkIns.method });
    if (!row) throw new Error("Could not record check-in");
    return { ...row, alreadyCheckedIn: false as const };
  });

  const streak = currentStreak(await checkInDays(userId), today);
  return { ...result, currentStreak: streak };
}

export async function getCheckInSummary(userId: string) {
  const today = gymDayKey(new Date());
  const days = await checkInDays(userId);

  const [totals] = await db
    .select({ total: count(), last: max(checkIns.checkedInAt) })
    .from(checkIns)
    .where(eq(checkIns.userId, userId));

  const monthPrefix = today.slice(0, 7); // "2026-12"
  return {
    checkedInToday: days.includes(today),
    currentStreak: currentStreak(days, today),
    thisMonth: days.filter((d) => d.startsWith(monthPrefix)).length,
    total: totals?.total ?? 0,
    lastCheckInAt: totals?.last ? new Date(totals.last) : null,
  };
}

export async function listCheckIns(userId: string, p: Pagination) {
  const [total] = await db.select({ value: count() }).from(checkIns).where(eq(checkIns.userId, userId));

  const rows = await db
    .select({ id: checkIns.id, checkedInAt: checkIns.checkedInAt, method: checkIns.method })
    .from(checkIns)
    .where(eq(checkIns.userId, userId))
    .orderBy(desc(checkIns.checkedInAt))
    .limit(p.pageSize)
    .offset(p.offset);

  return { rows, meta: pageMeta(total?.value ?? 0, p) };
}
