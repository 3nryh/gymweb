import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import {
  classes,
  classSessions,
  exercises,
  membershipPlans,
  payments,
  subscriptions,
  user,
} from "../db/schema";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Everything a test creates is tagged with this id, so cleanup only removes its own rows. */
export function newRunId() {
  return randomUUID().slice(0, 8);
}

export async function createPlan(
  runId: string,
  classLimitPerMonth: number | null = null,
  extra: { active?: boolean; priceMinor?: number } = {},
) {
  const [plan] = await db
    .insert(membershipPlans)
    .values({
      name: `Test plan ${runId}`,
      priceMinor: extra.priceMinor ?? 100_000,
      intervalDays: 30,
      classLimitPerMonth,
      active: extra.active ?? false, // hidden from the real plans page unless a test needs to buy it
    })
    .returning();
  if (!plan) throw new Error("plan not created");
  return plan;
}

/** Creates n members. With a planId each one also gets a live subscription. */
export async function createMembers(runId: string, n: number, planId?: string) {
  const ids = Array.from({ length: n }, (_, i) => `test-${runId}-${i}`);

  await db.insert(user).values(
    ids.map((id, i) => ({
      id,
      name: `Test Member ${i}`,
      email: `${runId}-${i}@test.local`,
      emailVerified: true,
    })),
  );

  if (planId) {
    const now = Date.now();
    await db.insert(subscriptions).values(
      ids.map((userId) => ({
        userId,
        planId,
        status: "active" as const,
        currentPeriodStart: new Date(now - DAY_MS),
        currentPeriodEnd: new Date(now + 29 * DAY_MS),
      })),
    );
  }
  return ids;
}

export async function createClassWithSessions(
  runId: string,
  opts: { capacity: number; startsInHours: number; sessions?: number },
) {
  const [cls] = await db
    .insert(classes)
    .values({ name: `Test class ${runId}`, defaultCapacity: opts.capacity, active: false })
    .returning();
  if (!cls) throw new Error("class not created");

  const startsAt = new Date(Date.now() + opts.startsInHours * HOUR_MS);
  const endsAt = new Date(startsAt.getTime() + HOUR_MS);
  const count = opts.sessions ?? 1;

  const sessions = await db
    .insert(classSessions)
    .values(Array.from({ length: count }, () => ({ classId: cls.id, startsAt, endsAt, capacity: opts.capacity })))
    .returning();

  return { cls, sessions };
}

export async function createExercise(runId: string) {
  const [exercise] = await db
    .insert(exercises)
    .values({ name: `Test exercise ${runId}`, muscleGroups: ["chest"] })
    .returning();
  if (!exercise) throw new Error("exercise not created");
  return exercise;
}

/**
 * Removes what a test created. Payments are deleted before subscriptions (a payment points at its
 * subscription), then deleting the users cascades to bookings, waitlist entries, notifications...
 */
export async function cleanup(opts: {
  userIds?: string[];
  classIds?: string[];
  planIds?: string[];
  exerciseIds?: string[];
}) {
  if (opts.userIds?.length) {
    await db.delete(payments).where(inArray(payments.userId, opts.userIds));
    await db.delete(subscriptions).where(inArray(subscriptions.userId, opts.userIds));
    await db.delete(user).where(inArray(user.id, opts.userIds));
  }
  for (const id of opts.classIds ?? []) await db.delete(classes).where(eq(classes.id, id));
  for (const id of opts.exerciseIds ?? []) await db.delete(exercises).where(eq(exercises.id, id));
  for (const id of opts.planIds ?? []) await db.delete(membershipPlans).where(eq(membershipPlans.id, id));
}
