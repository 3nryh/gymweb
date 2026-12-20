/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map callbacks need explicit any */
import { and, arrayContains, asc, count, eq, gt, gte, inArray, lt, min, type SQL } from "drizzle-orm";
import { db } from "../../db/client";
import { bookings, classes, classSessions, trainers, waitlistEntries } from "../../db/schema";
import { BadRequestError, NotFoundError } from "../../lib/errors";
import { DAY_MS } from "../../lib/time";

const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
type Difficulty = (typeof DIFFICULTIES)[number];

function parseDifficulty(value?: string): Difficulty | undefined {
  if (!value) return undefined;
  if (!(DIFFICULTIES as readonly string[]).includes(value)) {
    throw new BadRequestError("Difficulty must be beginner, intermediate or advanced");
  }
  return value as Difficulty;
}

type ClassFilters = { muscle?: string; difficulty?: string; trainerId?: string };

function classConditions(f: ClassFilters): SQL[] {
  const conditions: SQL[] = [eq(classes.active, true)];
  if (f.muscle) conditions.push(arrayContains(classes.muscleGroups, [f.muscle]));
  const difficulty = parseDifficulty(f.difficulty);
  if (difficulty) conditions.push(eq(classes.difficulty, difficulty));
  if (f.trainerId) conditions.push(eq(classes.trainerId, f.trainerId));
  return conditions;
}

// ---------------------------------------------------------------------------
// Classes (the catalogue)
// ---------------------------------------------------------------------------

export async function listClasses(filters: ClassFilters) {
  const rows = await db
    .select({
      id: classes.id,
      name: classes.name,
      description: classes.description,
      difficulty: classes.difficulty,
      muscleGroups: classes.muscleGroups,
      defaultCapacity: classes.defaultCapacity,
      trainerId: classes.trainerId,
      trainerName: trainers.name,
    })
    .from(classes)
    .leftJoin(trainers, eq(classes.trainerId, trainers.id))
    .where(and(...classConditions(filters)))
    .orderBy(asc(classes.name));

  const ids = rows.map((r: any) => r.id);
  const nextByClass = new Map<string, Date>();

  if (ids.length > 0) {
    const next = await db
      .select({ classId: classSessions.classId, nextAt: min(classSessions.startsAt) })
      .from(classSessions)
      .where(
        and(
          inArray(classSessions.classId, ids),
          eq(classSessions.status, "scheduled"),
          gt(classSessions.startsAt, new Date()),
        ),
      )
      .groupBy(classSessions.classId);

    for (const n of next as any[]) if (n.nextAt) nextByClass.set(n.classId, new Date(n.nextAt));
  }

  return rows.map((r: any) => ({ ...r, nextSessionAt: nextByClass.get(r.id) ?? null }));
}

export async function getClassDetail(userId: string, classId: string) {
  const [row] = await db
    .select({
      id: classes.id,
      name: classes.name,
      description: classes.description,
      difficulty: classes.difficulty,
      muscleGroups: classes.muscleGroups,
      defaultCapacity: classes.defaultCapacity,
      trainerId: classes.trainerId,
      trainerName: trainers.name,
      trainerBio: trainers.bio,
      trainerSpecialties: trainers.specialties,
    })
    .from(classes)
    .leftJoin(trainers, eq(classes.trainerId, trainers.id))
    .where(and(eq(classes.id, classId), eq(classes.active, true)))
    .limit(1);
  if (!row) throw new NotFoundError("Class not found");

  const now = new Date();
  const sessions = await listSessions(userId, {
    from: now,
    to: new Date(now.getTime() + 60 * DAY_MS),
    classId,
  });

  return { ...row, sessions };
}

// ---------------------------------------------------------------------------
// Sessions (the schedule), with live availability and the member's own status
// ---------------------------------------------------------------------------

type SessionFilters = ClassFilters & { from: Date; to: Date; classId?: string };

export async function listSessions(userId: string, f: SessionFilters) {
  const conditions: SQL[] = [
    eq(classSessions.status, "scheduled"),
    gte(classSessions.startsAt, f.from),
    lt(classSessions.startsAt, f.to),
    ...classConditions(f),
  ];
  if (f.classId) conditions.push(eq(classSessions.classId, f.classId));

  const rows = await db
    .select({
      id: classSessions.id,
      classId: classes.id,
      className: classes.name,
      difficulty: classes.difficulty,
      muscleGroups: classes.muscleGroups,
      trainerId: classes.trainerId,
      trainerName: trainers.name,
      startsAt: classSessions.startsAt,
      endsAt: classSessions.endsAt,
      capacity: classSessions.capacity,
    })
    .from(classSessions)
    .innerJoin(classes, eq(classSessions.classId, classes.id))
    .leftJoin(trainers, eq(classes.trainerId, trainers.id))
    .where(and(...conditions))
    .orderBy(asc(classSessions.startsAt));

  if (rows.length === 0) return [];
  const ids = rows.map((r: any) => r.id);

  // How many spots are taken
  const taken = await db
    .select({ sessionId: bookings.sessionId, value: count() })
    .from(bookings)
    .where(and(inArray(bookings.sessionId, ids), inArray(bookings.status, ["confirmed", "attended"])))
    .groupBy(bookings.sessionId);
  const takenBySession = new Map<string, number>(taken.map((t: any) => [t.sessionId, t.value]));

  // The member's own booking for each session
  const mine = await db
    .select({ id: bookings.id, sessionId: bookings.sessionId })
    .from(bookings)
    .where(
      and(
        eq(bookings.userId, userId),
        inArray(bookings.sessionId, ids),
        inArray(bookings.status, ["confirmed", "attended"]),
      ),
    );
  const myBookingBySession = new Map(mine.map((m: any) => [m.sessionId, m.id]));

  // The waitlist (first come, first served): sizes and the member's position
  const waiting = await db
    .select({ sessionId: waitlistEntries.sessionId, userId: waitlistEntries.userId })
    .from(waitlistEntries)
    .where(inArray(waitlistEntries.sessionId, ids))
    .orderBy(asc(waitlistEntries.createdAt), asc(waitlistEntries.id));

  const waitlistSize = new Map<string, number>();
  const myPosition = new Map<string, number>();
  for (const w of waiting) {
    const position = (waitlistSize.get(w.sessionId) ?? 0) + 1;
    waitlistSize.set(w.sessionId, position);
    if (w.userId === userId) myPosition.set(w.sessionId, position);
  }

  return rows.map((r: any) => {
    const bookedCount = takenBySession.get(r.id) ?? 0;
    const myBookingId = myBookingBySession.get(r.id) ?? null;
    const myWaitlistPosition = myPosition.get(r.id) ?? null;
    return {
      ...r,
      bookedCount,
      spotsLeft: Math.max(0, r.capacity - bookedCount),
      waitlistCount: waitlistSize.get(r.id) ?? 0,
      myStatus: myBookingId ? ("booked" as const) : myWaitlistPosition ? ("waitlisted" as const) : null,
      myBookingId,
      myWaitlistPosition,
    };
  });
}
