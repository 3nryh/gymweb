/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so Tx type and map callbacks need explicit any */
import { and, asc, count, desc, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db } from "../../db/client";
import {
  bookings,
  classes,
  classSessions,
  membershipPlans,
  subscriptions,
  trainers,
  user as userTable,
  waitlistEntries,
} from "../../db/schema";
import { env } from "../../env";
import { sendNotificationEmail } from "../../lib/email";
import { AppError, ConflictError, NotFoundError } from "../../lib/errors";
import { logger } from "../../lib/logger";
import { formatGymDateTime, gymMonthRange } from "../../lib/time";
import { createNotification } from "../notifications/service";

/** Members can cancel up to this many hours before a class starts. */
export const CANCEL_CUTOFF_HOURS = 2;
const HOUR_MS = 60 * 60 * 1000;

type Tx = any;

type SessionInfo = { id: string; startsAt: Date; capacity: number };

// ---------------------------------------------------------------------------
// Rules: who may take a spot?
// ---------------------------------------------------------------------------

/**
 * Returns the reason this member cannot take a spot, or null if they can.
 * Rules: a paid membership that is still running when the class starts, and the plan's
 * "classes per calendar month" limit. (Uses tx so it sees the same snapshot as the booking.)
 */
async function eligibilityProblem(
  tx: Tx,
  userId: string,
  session: { startsAt: Date },
  now: Date,
): Promise<AppError | null> {
  const [live] = await tx
    .select({
      periodEnd: subscriptions.currentPeriodEnd,
      monthlyLimit: membershipPlans.classLimitPerMonth,
    })
    .from(subscriptions)
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .where(
      and(
        eq(subscriptions.userId, userId),
        inArray(subscriptions.status, ["active", "past_due"]),
        gt(subscriptions.currentPeriodEnd, now),
      ),
    )
    .orderBy(desc(subscriptions.createdAt))
    .limit(1);

  if (!live) {
    return new AppError(403, "MEMBERSHIP_REQUIRED", "You need an active membership to book classes.");
  }
  if (live.periodEnd && session.startsAt >= live.periodEnd) {
    return new AppError(
      403,
      "MEMBERSHIP_ENDS_BEFORE_CLASS",
      "Your membership ends before this class. Renew your plan to book it.",
    );
  }

  if (live.monthlyLimit !== null) {
    const month = gymMonthRange(session.startsAt);
    const [used] = await tx
      .select({ value: count() })
      .from(bookings)
      .innerJoin(classSessions, eq(bookings.sessionId, classSessions.id))
      .where(
        and(
          eq(bookings.userId, userId),
          inArray(bookings.status, ["confirmed", "attended"]),
          gte(classSessions.startsAt, month.start),
          lt(classSessions.startsAt, month.end),
        ),
      );
    if ((used?.value ?? 0) >= live.monthlyLimit) {
      return new AppError(
        403,
        "CLASS_LIMIT_REACHED",
        `You have used all ${live.monthlyLimit} classes included in your plan for this month.`,
      );
    }
  }

  return null;
}

/** Re-confirms an old (canceled) booking row, or creates a new one. Returns the booking id. */
async function upsertConfirmedBooking(
  tx: Tx,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<string> {
  const [existing] = await tx
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(eq(bookings.userId, userId), eq(bookings.sessionId, sessionId)))
    .limit(1);

  if (existing) {
    const [row] = await tx
      .update(bookings)
      .set({ status: "confirmed", canceledAt: null, createdAt: now })
      .where(eq(bookings.id, existing.id))
      .returning({ id: bookings.id });
    if (!row) throw new Error("Could not re-confirm booking");
    return row.id;
  }

  const [row] = await tx
    .insert(bookings)
    .values({ userId, sessionId, status: "confirmed" })
    .returning({ id: bookings.id });
  if (!row) throw new Error("Could not create booking");
  return row.id;
}

// ---------------------------------------------------------------------------
// Booking
// ---------------------------------------------------------------------------

export type BookResult =
  | { outcome: "booked"; bookingId: string }
  | { outcome: "waitlisted"; waitlistPosition: number };

/**
 * Takes a spot, or joins the waitlist when the class is full.
 *
 * Why this cannot overbook: everything runs in one transaction that first locks the session row
 * (SELECT ... FOR UPDATE). Two people booking the last spot at the same moment queue up on that
 * lock, so the second one sees the spot already taken. A per-member advisory lock stops one
 * member from beating their monthly limit by double-clicking.
 *
 * Every query inside the transaction uses `tx` (never `db`), otherwise a waiting transaction
 * could hold a connection while asking for another one.
 */
export async function bookSession(buyer: { id: string }, sessionId: string): Promise<BookResult> {
  const now = new Date();

  const result = await db.transaction(async (tx: any): Promise<BookResult> => {
    // 1. Serialise this member's own booking actions
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${buyer.id}))`);

    // 2. The session must exist, be on, and not have started
    const [session] = await tx
      .select({
        id: classSessions.id,
        startsAt: classSessions.startsAt,
        capacity: classSessions.capacity,
        status: classSessions.status,
      })
      .from(classSessions)
      .where(eq(classSessions.id, sessionId))
      .limit(1);

    if (!session) throw new NotFoundError("Class session not found");
    if (session.status !== "scheduled") throw new ConflictError("This class session was canceled");
    if (session.startsAt <= now) throw new ConflictError("This class has already started");

    // 3. Membership and monthly limit
    const problem = await eligibilityProblem(tx, buyer.id, session, now);
    if (problem) throw problem;

    // 4. Not already booked, not already waiting
    const [existing] = await tx
      .select({ id: bookings.id, status: bookings.status })
      .from(bookings)
      .where(and(eq(bookings.userId, buyer.id), eq(bookings.sessionId, sessionId)))
      .limit(1);
    if (existing && existing.status !== "canceled") {
      throw new ConflictError("You are already booked into this class");
    }

    const [onList] = await tx
      .select({ id: waitlistEntries.id })
      .from(waitlistEntries)
      .where(and(eq(waitlistEntries.userId, buyer.id), eq(waitlistEntries.sessionId, sessionId)))
      .limit(1);
    if (onList) throw new ConflictError("You are already on the waitlist for this class");

    // 5. Lock the session and count the taken spots. Only this part is serialised across members.
    const [locked] = await tx
      .select({ capacity: classSessions.capacity, status: classSessions.status })
      .from(classSessions)
      .where(eq(classSessions.id, sessionId))
      .for("update");
    if (!locked || locked.status !== "scheduled") {
      throw new ConflictError("This class session was canceled");
    }

    const [occupied] = await tx
      .select({ value: count() })
      .from(bookings)
      .where(and(eq(bookings.sessionId, sessionId), inArray(bookings.status, ["confirmed", "attended"])));

    if ((occupied?.value ?? 0) < locked.capacity) {
      const bookingId = await upsertConfirmedBooking(tx, buyer.id, sessionId, now);
      return { outcome: "booked", bookingId };
    }

    // 6. Full: join the waitlist (first come, first served)
    await tx.insert(waitlistEntries).values({ userId: buyer.id, sessionId });
    const [waiting] = await tx
      .select({ value: count() })
      .from(waitlistEntries)
      .where(eq(waitlistEntries.sessionId, sessionId));
    return { outcome: "waitlisted", waitlistPosition: waiting?.value ?? 1 };
  });

  void notifyBookingOutcome(buyer.id, sessionId, result);
  return result;
}

// ---------------------------------------------------------------------------
// Canceling and the waitlist
// ---------------------------------------------------------------------------

/** Gives the freed spot to the first waitlisted member who is still eligible. */
async function promoteFromWaitlist(
  tx: Tx,
  session: SessionInfo,
  now: Date,
): Promise<{ userId: string; bookingId: string } | null> {
  const [occupied] = await tx
    .select({ value: count() })
    .from(bookings)
    .where(and(eq(bookings.sessionId, session.id), inArray(bookings.status, ["confirmed", "attended"])));
  if ((occupied?.value ?? 0) >= session.capacity) return null;

  const queue = await tx
    .select()
    .from(waitlistEntries)
    .where(eq(waitlistEntries.sessionId, session.id))
    .orderBy(asc(waitlistEntries.createdAt), asc(waitlistEntries.id));

  for (const entry of queue) {
    const problem = await eligibilityProblem(tx, entry.userId, session, now);
    if (problem) continue; // e.g. membership lapsed: skip, they keep their place in the queue

    await tx.delete(waitlistEntries).where(eq(waitlistEntries.id, entry.id));
    const bookingId = await upsertConfirmedBooking(tx, entry.userId, session.id, now);
    return { userId: entry.userId, bookingId };
  }
  return null;
}

export async function cancelBooking(userId: string, bookingId: string) {
  const now = new Date();

  const promoted = await db.transaction(async (tx: any) => {
    // Find the booking (must be the member's own) so we know which session to lock
    const [row] = await tx
      .select({ sessionId: bookings.sessionId })
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
      .limit(1);
    if (!row) throw new NotFoundError("Booking not found");

    // Lock the session first, THEN re-read the booking. Two cancels of the same booking
    // would otherwise both free "the" spot and promote two people.
    const [session] = await tx
      .select({
        id: classSessions.id,
        startsAt: classSessions.startsAt,
        capacity: classSessions.capacity,
        status: classSessions.status,
      })
      .from(classSessions)
      .where(eq(classSessions.id, row.sessionId))
      .for("update");
    if (!session) throw new NotFoundError("Class session not found");

    const [booking] = await tx
      .select({ status: bookings.status })
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);
    if (!booking || booking.status !== "confirmed") {
      throw new ConflictError("This booking cannot be canceled");
    }

    if (session.startsAt.getTime() - now.getTime() < CANCEL_CUTOFF_HOURS * HOUR_MS) {
      throw new ConflictError(
        `Bookings can only be canceled up to ${CANCEL_CUTOFF_HOURS} hours before the class starts.`,
      );
    }

    await tx
      .update(bookings)
      .set({ status: "canceled", canceledAt: now })
      .where(eq(bookings.id, bookingId));

    if (session.status !== "scheduled") return { next: null, sessionId: session.id };
    const next = await promoteFromWaitlist(tx, session, now);
    return { next, sessionId: session.id };
  });

  if (promoted.next) void notifyPromoted(promoted.next.userId, promoted.sessionId);
  return { canceled: true as const, promotedSomeone: promoted.next !== null };
}

/**
 * Gives open spots to waiting members, first in line first. Used when an admin raises a
 * session's capacity. Returns how many members were promoted.
 */
export async function fillOpenSpots(sessionId: string): Promise<number> {
  const now = new Date();
  const promotedUserIds: string[] = [];

  await db.transaction(async (tx: any) => {
    const [session] = await tx
      .select({
        id: classSessions.id,
        startsAt: classSessions.startsAt,
        capacity: classSessions.capacity,
        status: classSessions.status,
      })
      .from(classSessions)
      .where(eq(classSessions.id, sessionId))
      .for("update");

    if (!session || session.status !== "scheduled" || session.startsAt <= now) return;

    for (let i = 0; i < 200; i++) {
      const next = await promoteFromWaitlist(tx, session, now);
      if (!next) break;
      promotedUserIds.push(next.userId);
    }
  });

  for (const userId of promotedUserIds) void notifyPromoted(userId, sessionId);
  return promotedUserIds.length;
}

export async function leaveWaitlist(userId: string, sessionId: string) {
  const removed = await db
    .delete(waitlistEntries)
    .where(and(eq(waitlistEntries.userId, userId), eq(waitlistEntries.sessionId, sessionId)))
    .returning({ id: waitlistEntries.id });
  if (removed.length === 0) throw new NotFoundError("You are not on the waitlist for this class");
  return { left: true as const };
}

// ---------------------------------------------------------------------------
// Reading the member's bookings
// ---------------------------------------------------------------------------

export async function listMyBookings(userId: string) {
  const now = new Date();

  const baseSelect = {
    id: bookings.id,
    status: bookings.status,
    sessionId: classSessions.id,
    sessionStatus: classSessions.status,
    startsAt: classSessions.startsAt,
    endsAt: classSessions.endsAt,
    classId: classes.id,
    className: classes.name,
    trainerName: trainers.name,
  };

  const upcomingRows = await db
    .select(baseSelect)
    .from(bookings)
    .innerJoin(classSessions, eq(bookings.sessionId, classSessions.id))
    .innerJoin(classes, eq(classSessions.classId, classes.id))
    .leftJoin(trainers, eq(classes.trainerId, trainers.id))
    .where(
      and(eq(bookings.userId, userId), eq(bookings.status, "confirmed"), gt(classSessions.startsAt, now)),
    )
    .orderBy(asc(classSessions.startsAt));

  const pastRows = await db
    .select(baseSelect)
    .from(bookings)
    .innerJoin(classSessions, eq(bookings.sessionId, classSessions.id))
    .innerJoin(classes, eq(classSessions.classId, classes.id))
    .leftJoin(trainers, eq(classes.trainerId, trainers.id))
    .where(
      and(
        eq(bookings.userId, userId),
        inArray(bookings.status, ["confirmed", "attended"]),
        lte(classSessions.startsAt, now),
      ),
    )
    .orderBy(desc(classSessions.startsAt))
    .limit(20);

  const upcoming = upcomingRows.map((r: any) => ({
    ...r,
    canCancel:
      r.sessionStatus === "scheduled" &&
      r.startsAt.getTime() - now.getTime() >= CANCEL_CUTOFF_HOURS * HOUR_MS,
  }));

  // Waitlist entries for classes that have not started, with the member's place in line
  const mine = await db
    .select({
      sessionId: classSessions.id,
      startsAt: classSessions.startsAt,
      classId: classes.id,
      className: classes.name,
      trainerName: trainers.name,
    })
    .from(waitlistEntries)
    .innerJoin(classSessions, eq(waitlistEntries.sessionId, classSessions.id))
    .innerJoin(classes, eq(classSessions.classId, classes.id))
    .leftJoin(trainers, eq(classes.trainerId, trainers.id))
    .where(and(eq(waitlistEntries.userId, userId), gt(classSessions.startsAt, now)))
    .orderBy(asc(classSessions.startsAt));

  let waitlist: Array<(typeof mine)[number] & { position: number }> = [];
  if (mine.length > 0) {
    const queue = await db
      .select({ sessionId: waitlistEntries.sessionId, userId: waitlistEntries.userId })
      .from(waitlistEntries)
      .where(inArray(waitlistEntries.sessionId, mine.map((m: any) => m.sessionId)))
      .orderBy(asc(waitlistEntries.createdAt), asc(waitlistEntries.id));

    const counters = new Map<string, number>();
    const positions = new Map<string, number>();
    for (const q of queue) {
      const place = (counters.get(q.sessionId) ?? 0) + 1;
      counters.set(q.sessionId, place);
      if (q.userId === userId) positions.set(q.sessionId, place);
    }
    waitlist = mine.map((m: any) => ({ ...m, position: positions.get(m.sessionId) ?? 1 }));
  }

  return { upcoming, waitlist, past: pastRows };
}

// ---------------------------------------------------------------------------
// Notifications (after the transaction is committed; never fail the booking)
// ---------------------------------------------------------------------------

async function loadSessionLabel(sessionId: string) {
  const [row] = await db
    .select({ className: classes.name, startsAt: classSessions.startsAt })
    .from(classSessions)
    .innerJoin(classes, eq(classSessions.classId, classes.id))
    .where(eq(classSessions.id, sessionId))
    .limit(1);
  return row ?? null;
}

async function notifyBookingOutcome(userId: string, sessionId: string, result: BookResult) {
  if (env.NODE_ENV === "test") return; // keep automated tests fast and free of background writes
  try {
    const label = await loadSessionLabel(sessionId);
    if (!label) return;
    const when = formatGymDateTime(label.startsAt);

    if (result.outcome === "booked") {
      await createNotification({
        userId,
        type: "booking_confirmed",
        title: "Booking confirmed",
        body: `You are booked into ${label.className} on ${when}.`,
      });
    } else {
      await createNotification({
        userId,
        type: "waitlist_joined",
        title: "You are on the waitlist",
        body: `${label.className} on ${when} is full. You are number ${result.waitlistPosition} on the waitlist. We will tell you if a spot opens.`,
      });
    }
  } catch (err) {
    logger.error("Could not create booking notification", err);
  }
}

async function notifyPromoted(userId: string, sessionId: string) {
  if (env.NODE_ENV === "test") return;
  try {
    const label = await loadSessionLabel(sessionId);
    if (!label) return;
    const [person] = await db
      .select({ email: userTable.email, name: userTable.name })
      .from(userTable)
      .where(eq(userTable.id, userId))
      .limit(1);
    if (!person) return;

    const when = formatGymDateTime(label.startsAt);
    const title = "A spot opened up!";
    const body = `Good news: you now have a place in ${label.className} on ${when}.`;

    await createNotification({ userId, type: "waitlist_promoted", title, body });
    await sendNotificationEmail({
      to: person.email,
      name: person.name,
      subject: `You are in: ${label.className}`,
      heading: title,
      message: body.charAt(0).toLowerCase() + body.slice(1),
      cta: { label: "View my bookings", url: `${env.FRONTEND_URL}/app/bookings` },
    });
  } catch (err) {
    logger.error("Could not notify promoted member", err);
  }
}
