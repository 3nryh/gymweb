/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map callbacks need explicit any */
import { and, count, eq, gt, gte, inArray, lt, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db/client";
import {
  bookings,
  classSessions,
  contactMessages,
  payments,
  subscriptions,
  user,
} from "../../db/schema";
import { DAY_MS, gymDayKey } from "../../lib/time";
import type { AuthEnv } from "../../middleware/auth";

/** The last n calendar days at the gym, oldest first, as "YYYY-MM-DD". */
function lastDays(n: number): string[] {
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => gymDayKey(new Date(now - (n - 1 - i) * DAY_MS)));
}

export const adminStatsRoutes = new Hono<AuthEnv>().get("/", async (c) => {
  const now = new Date();
  const since30 = new Date(now.getTime() - 30 * DAY_MS);
  const since14 = new Date(now.getTime() - 14 * DAY_MS);

  const [members] = await db.select({ value: count() }).from(user).where(eq(user.role, "member"));

  const [activeSubs] = await db
    .select({ value: count() })
    .from(subscriptions)
    .where(
      and(inArray(subscriptions.status, ["active", "past_due"]), gt(subscriptions.currentPeriodEnd, now)),
    );

  const [revenue] = await db
    .select({ value: sql<number>`coalesce(sum(${payments.amountMinor}), 0)::float8` })
    .from(payments)
    .where(and(eq(payments.status, "succeeded"), gte(payments.createdAt, since30)));

  const [upcoming] = await db
    .select({ value: count() })
    .from(bookings)
    .innerJoin(classSessions, eq(bookings.sessionId, classSessions.id))
    .where(and(eq(bookings.status, "confirmed"), gt(classSessions.startsAt, now)));

  const [newMessages] = await db
    .select({ value: count() })
    .from(contactMessages)
    .where(eq(contactMessages.status, "new"));

  // Revenue per day (last 30 days)
  const payDay = sql<string>`to_char(${payments.createdAt} at time zone 'Africa/Lagos', 'YYYY-MM-DD')`;
  const revenueRows = await db
    .select({ day: payDay, amountMinor: sql<number>`sum(${payments.amountMinor})::float8` })
    .from(payments)
    .where(and(eq(payments.status, "succeeded"), gte(payments.createdAt, since30)))
    .groupBy(payDay);
  const revenueByDayMap = new Map(revenueRows.map((r: any) => [r.day, r.amountMinor]));

  // Attendance: bookings for classes held in the last 14 days, per day
  const classDay = sql<string>`to_char(${classSessions.startsAt} at time zone 'Africa/Lagos', 'YYYY-MM-DD')`;
  const attendanceRows = await db
    .select({ day: classDay, value: count() })
    .from(bookings)
    .innerJoin(classSessions, eq(bookings.sessionId, classSessions.id))
    .where(
      and(
        inArray(bookings.status, ["confirmed", "attended"]),
        gte(classSessions.startsAt, since14),
        lt(classSessions.startsAt, now),
      ),
    )
    .groupBy(classDay);
  const attendanceMap = new Map(attendanceRows.map((r: any) => [r.day, r.value]));

  // Fill rate: spots taken / spots available, for classes held in the last 30 days
  const bookedPerSession = db
    .select({
      sessionId: bookings.sessionId,
      cnt: sql<number>`count(*)`.as("cnt"),
    })
    .from(bookings)
    .where(inArray(bookings.status, ["confirmed", "attended"]))
    .groupBy(bookings.sessionId)
    .as("booked_per_session");

  const [fill] = await db
    .select({
      booked: sql<number>`coalesce(sum(${bookedPerSession.cnt}), 0)::float8`,
      capacity: sql<number>`coalesce(sum(${classSessions.capacity}), 0)::float8`,
    })
    .from(classSessions)
    .leftJoin(bookedPerSession, eq(bookedPerSession.sessionId, classSessions.id))
    .where(
      and(
        eq(classSessions.status, "scheduled"),
        gte(classSessions.startsAt, since30),
        lt(classSessions.startsAt, now),
      ),
    );

  const fillRate = fill && fill.capacity > 0 ? fill.booked / fill.capacity : 0;

  return c.json({
    data: {
      totals: {
        members: members?.value ?? 0,
        activeMemberships: activeSubs?.value ?? 0,
        revenue30dMinor: revenue?.value ?? 0,
        upcomingBookings: upcoming?.value ?? 0,
        newMessages: newMessages?.value ?? 0,
        fillRate,
      },
      revenueByDay: lastDays(30).map((day) => ({ day, amountMinor: revenueByDayMap.get(day) ?? 0 })),
      attendanceByDay: lastDays(14).map((day) => ({ day, count: attendanceMap.get(day) ?? 0 })),
    },
  });
});
