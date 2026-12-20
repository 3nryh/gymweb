/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map/tx callbacks need explicit any */
import { and, asc, count, eq, gte, inArray, lt, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import {
  bookings,
  classes,
  classSessions,
  trainers,
  user,
  waitlistEntries,
} from "../../db/schema";
import { env } from "../../env";
import { sendNotificationEmail } from "../../lib/email";
import { BadRequestError, ConflictError, NotFoundError } from "../../lib/errors";
import { logger } from "../../lib/logger";
import { DAY_MS, formatGymDateTime } from "../../lib/time";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { fillOpenSpots } from "../bookings/service";
import { createNotification } from "../notifications/service";
import { recordAudit } from "./audit";
import { dateString, uuidParam } from "./common";

const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

const listQuery = z.object({
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
  classId: z.string().uuid().optional(),
});

const createBody = z.object({
  classId: z.string().uuid(),
  startsAt: dateString,
  endsAt: dateString,
  capacity: z.number().int().min(1).max(500).optional(),
  repeatWeeks: z.number().int().min(1).max(12).optional(),
});

const patchBody = z
  .object({
    capacity: z.number().int().min(1).max(500).optional(),
    startsAt: dateString.optional(),
    endsAt: dateString.optional(),
  })
  .refine((v) => v.capacity !== undefined || v.startsAt !== undefined || v.endsAt !== undefined, {
    message: "Nothing to change",
  });

// ---------------------------------------------------------------------------
// Telling members about changes (after the database work is committed)
// ---------------------------------------------------------------------------

async function notifyMembers(
  userIds: string[],
  sessionId: string,
  make: (className: string, when: string) => { title: string; body: string },
  options: { email: boolean },
) {
  if (userIds.length === 0) return;
  try {
    const [label] = await db
      .select({ className: classes.name, startsAt: classSessions.startsAt })
      .from(classSessions)
      .innerJoin(classes, eq(classSessions.classId, classes.id))
      .where(eq(classSessions.id, sessionId))
      .limit(1);
    if (!label) return;

    const { title, body } = make(label.className, formatGymDateTime(label.startsAt));

    const people = options.email
      ? await db
          .select({ id: user.id, email: user.email, name: user.name })
          .from(user)
          .where(inArray(user.id, userIds))
      : [];
    const byId = new Map<string, any>(people.map((p: any) => [p.id, p]));

    for (const userId of userIds) {
      await createNotification({ userId, type: "session_changed", title, body });
      const person = byId.get(userId);
      if (options.email && person) {
        await sendNotificationEmail({
          to: person.email,
          name: person.name,
          subject: title,
          heading: title,
          message: body.charAt(0).toLowerCase() + body.slice(1),
          cta: { label: "View my bookings", url: `${env.FRONTEND_URL}/app/bookings` },
        });
      }
    }
  } catch (err) {
    logger.error("Could not notify members about a session change", err);
  }
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

export const adminSessionsRoutes = new Hono<AuthEnv>()
  // Includes canceled sessions. Default window: from 2 days ago to 30 days ahead.
  .get("/", validate("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const now = Date.now();

    const from = q.from ? new Date(q.from) : new Date(now - 2 * DAY_MS);
    const to = q.to ? new Date(q.to) : new Date(now + 30 * DAY_MS);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new BadRequestError("Invalid date range");
    }
    if (to.getTime() - from.getTime() > 120 * DAY_MS) {
      throw new BadRequestError("Please ask for at most 120 days at a time");
    }

    const conditions: SQL[] = [gte(classSessions.startsAt, from), lt(classSessions.startsAt, to)];
    if (q.classId) conditions.push(eq(classSessions.classId, q.classId));

    const rows = await db
      .select({
        id: classSessions.id,
        classId: classes.id,
        className: classes.name,
        trainerName: trainers.name,
        startsAt: classSessions.startsAt,
        endsAt: classSessions.endsAt,
        capacity: classSessions.capacity,
        status: classSessions.status,
      })
      .from(classSessions)
      .innerJoin(classes, eq(classSessions.classId, classes.id))
      .leftJoin(trainers, eq(classes.trainerId, trainers.id))
      .where(and(...conditions))
      .orderBy(asc(classSessions.startsAt))
      .limit(500);

    if (rows.length === 0) return c.json({ data: [] });
    const ids = rows.map((r: any) => r.id);

    const taken = await db
      .select({ sessionId: bookings.sessionId, value: count() })
      .from(bookings)
      .where(and(inArray(bookings.sessionId, ids), inArray(bookings.status, ["confirmed", "attended"])))
      .groupBy(bookings.sessionId);
    const takenBySession = new Map(taken.map((t: any) => [t.sessionId, t.value]));

    const waiting = await db
      .select({ sessionId: waitlistEntries.sessionId, value: count() })
      .from(waitlistEntries)
      .where(inArray(waitlistEntries.sessionId, ids))
      .groupBy(waitlistEntries.sessionId);
    const waitingBySession = new Map(waiting.map((w: any) => [w.sessionId, w.value]));

    return c.json({
      data: rows.map((r: any) => ({
        ...r,
        bookedCount: takenBySession.get(r.id) ?? 0,
        waitlistCount: waitingBySession.get(r.id) ?? 0,
      })),
    });
  })

  // One session, or the same session repeated weekly for up to 12 weeks
  .post("/", validate("json", createBody), async (c) => {
    const body = c.req.valid("json");
    const actor = c.get("user");

    const startsAt = new Date(body.startsAt);
    const endsAt = new Date(body.endsAt);
    if (endsAt <= startsAt) throw new BadRequestError("The end time must be after the start time");
    if (endsAt.getTime() - startsAt.getTime() > 8 * HOUR_MS) {
      throw new BadRequestError("A session cannot be longer than 8 hours");
    }
    if (startsAt <= new Date()) throw new BadRequestError("The start time must be in the future");

    const [cls] = await db
      .select({ id: classes.id, name: classes.name, defaultCapacity: classes.defaultCapacity })
      .from(classes)
      .where(eq(classes.id, body.classId))
      .limit(1);
    if (!cls) throw new NotFoundError("Class not found");

    const weeks = body.repeatWeeks ?? 1;
    const capacity = body.capacity ?? cls.defaultCapacity;
    const rows = Array.from({ length: weeks }, (_, i) => ({
      classId: cls.id,
      startsAt: new Date(startsAt.getTime() + i * WEEK_MS),
      endsAt: new Date(endsAt.getTime() + i * WEEK_MS),
      capacity,
    }));

await db.transaction(async (tx: any) => {
      const created = await tx.insert(classSessions).values(rows).returning({ id: classSessions.id });
      await recordAudit(tx, {
        actorId: actor.id,
        action: "session.create",
        entity: "class_session",
        entityId: created[0]?.id ?? null,
        meta: { class: cls.name, count: rows.length, firstStartsAt: startsAt.toISOString(), capacity },
      });
    });

    return c.json({ data: { created: rows.length } });
  })

  // Change capacity and/or times of a future session
  .patch("/:id", validate("param", uuidParam), validate("json", patchBody), async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const actor = c.get("user");
    const now = new Date();

    const result = await db.transaction(async (tx: any) => {
      const [session] = await tx
        .select()
        .from(classSessions)
        .where(eq(classSessions.id, id))
        .for("update");
      if (!session) throw new NotFoundError("Session not found");
      if (session.status !== "scheduled") throw new ConflictError("This session was canceled");
      if (session.startsAt <= now) throw new ConflictError("Sessions that already started cannot be edited");

      const startsAt = body.startsAt ? new Date(body.startsAt) : session.startsAt;
      const endsAt = body.endsAt ? new Date(body.endsAt) : session.endsAt;
      if (endsAt <= startsAt) throw new BadRequestError("The end time must be after the start time");
      if (startsAt <= now) throw new BadRequestError("The start time must be in the future");

      const timeChanged =
        startsAt.getTime() !== session.startsAt.getTime() ||
        endsAt.getTime() !== session.endsAt.getTime();

      const capacity = body.capacity ?? session.capacity;
      if (capacity < session.capacity) {
        const [taken] = await tx
          .select({ value: count() })
          .from(bookings)
          .where(and(eq(bookings.sessionId, id), inArray(bookings.status, ["confirmed", "attended"])));
        if ((taken?.value ?? 0) > capacity) {
          throw new ConflictError(
            `${taken?.value} members are already booked. Choose a capacity of at least ${taken?.value}.`,
          );
        }
      }

      await tx
        .update(classSessions)
        .set({ capacity, startsAt, endsAt })
        .where(eq(classSessions.id, id));

      await recordAudit(tx, {
        actorId: actor.id,
        action: "session.update",
        entity: "class_session",
        entityId: id,
        meta: {
          capacity: { from: session.capacity, to: capacity },
          timeChanged,
          startsAt: startsAt.toISOString(),
        },
      });

      const booked = timeChanged
        ? await tx
            .select({ userId: bookings.userId })
            .from(bookings)
            .where(and(eq(bookings.sessionId, id), eq(bookings.status, "confirmed")))
        : [];

      return {
        timeChanged,
        capacityIncreased: capacity > session.capacity,
        bookedUserIds: booked.map((b: any) => b.userId),
      };
    });

    if (result.timeChanged) {
      void notifyMembers(
        result.bookedUserIds,
        id,
        (className, when) => ({
          title: "Class time changed",
          body: `${className} has moved. It now starts ${when}. You can cancel from My bookings if it no longer suits you.`,
        }),
        { email: true },
      );
    }
    // More room: waiting members take the new spots straight away
    if (result.capacityIncreased) await fillOpenSpots(id);

    return c.json({ data: { id, ok: true as const } });
  })

  // Cancels the session, every booking on it, and the waitlist. Everyone affected is told.
  .post("/:id/cancel", validate("param", uuidParam), async (c) => {
    const { id } = c.req.valid("param");
    const actor = c.get("user");
    const now = new Date();

    const result = await db.transaction(async (tx: any) => {
      const [session] = await tx
        .select()
        .from(classSessions)
        .where(eq(classSessions.id, id))
        .for("update");
      if (!session) throw new NotFoundError("Session not found");
      if (session.status !== "scheduled") throw new ConflictError("This session is already canceled");

      await tx.update(classSessions).set({ status: "canceled" }).where(eq(classSessions.id, id));

      const canceled = await tx
        .update(bookings)
        .set({ status: "canceled", canceledAt: now })
        .where(and(eq(bookings.sessionId, id), eq(bookings.status, "confirmed")))
        .returning({ userId: bookings.userId });

      const cleared = await tx
        .delete(waitlistEntries)
        .where(eq(waitlistEntries.sessionId, id))
        .returning({ userId: waitlistEntries.userId });

      await recordAudit(tx, {
        actorId: actor.id,
        action: "session.cancel",
        entity: "class_session",
        entityId: id,
        meta: { bookingsCanceled: canceled.length, waitlistCleared: cleared.length },
      });

      return {
        bookedUserIds: canceled.map((b: any) => b.userId),
        waitingUserIds: cleared.map((w: any) => w.userId),
      };
    });

    const message = (className: string, when: string) => ({
      title: "Class canceled",
      body: `${className} on ${when} was canceled by the gym. We are sorry for the inconvenience.`,
    });
    void notifyMembers(result.bookedUserIds, id, message, { email: true });
    void notifyMembers(result.waitingUserIds, id, message, { email: false });

    return c.json({
      data: {
        id,
        bookingsCanceled: result.bookedUserIds.length,
        waitlistCleared: result.waitingUserIds.length,
      },
    });
  });
