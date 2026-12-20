/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map callback needs explicit any */
import { and, asc, count, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../db/client";
import { bookings, waitlistEntries } from "../db/schema";
import { AppError } from "../lib/errors";
import { bookSession, cancelBooking } from "../modules/bookings/service";
import {
  cleanup,
  createClassWithSessions,
  createMembers,
  createPlan,
  newRunId,
} from "./helpers";

const runId = newRunId();
const created = { userIds: [] as string[], classIds: [] as string[], planIds: [] as string[] };

async function confirmedCount(sessionId: string) {
  const [row] = await db
    .select({ value: count() })
    .from(bookings)
    .where(and(eq(bookings.sessionId, sessionId), inArray(bookings.status, ["confirmed", "attended"])));
  return row?.value ?? 0;
}

async function waitlistOrder(sessionId: string) {
  const rows = await db
    .select({ userId: waitlistEntries.userId })
    .from(waitlistEntries)
    .where(eq(waitlistEntries.sessionId, sessionId))
    .orderBy(asc(waitlistEntries.createdAt), asc(waitlistEntries.id));
  return rows.map((r: any) => r.userId);
}

afterAll(async () => {
  await cleanup(created);
});

describe("capacity and waitlist", () => {
  let sessionId = "";
  let members: string[] = [];

  beforeAll(async () => {
    const plan = await createPlan(`${runId}-cap`);
    members = await createMembers(`${runId}-cap`, 50, plan.id);
    const { cls, sessions } = await createClassWithSessions(`${runId}-cap`, {
      capacity: 10,
      startsInHours: 72,
    });
    sessionId = sessions[0]!.id;
    created.planIds.push(plan.id);
    created.userIds.push(...members);
    created.classIds.push(cls.id);
  });

  it("50 simultaneous requests for 10 spots: exactly 10 are booked, 40 are waitlisted", async () => {
    const results = await Promise.all(members.map((id) => bookSession({ id }, sessionId)));

    expect(results.filter((r) => r.outcome === "booked")).toHaveLength(10);
    expect(results.filter((r) => r.outcome === "waitlisted")).toHaveLength(40);

    expect(await confirmedCount(sessionId)).toBe(10);
    expect(await waitlistOrder(sessionId)).toHaveLength(40);
  });

  it("the same member clicking 5 times at once gets one spot, not five", async () => {
    const plan = await createPlan(`${runId}-dbl`);
    const [member] = await createMembers(`${runId}-dbl`, 1, plan.id);
    const { cls, sessions } = await createClassWithSessions(`${runId}-dbl`, {
      capacity: 10,
      startsInHours: 72,
    });
    created.planIds.push(plan.id);
    created.userIds.push(member!);
    created.classIds.push(cls.id);

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => bookSession({ id: member! }, sessions[0]!.id)),
    );

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(4);
    expect(await confirmedCount(sessions[0]!.id)).toBe(1);
  });

  it("canceling promotes the first person on the waitlist and keeps the class at capacity", async () => {
    const [firstInLine] = await waitlistOrder(sessionId);
    expect(firstInLine).toBeDefined();

    const [booked] = await db
      .select({ id: bookings.id, userId: bookings.userId })
      .from(bookings)
      .where(and(eq(bookings.sessionId, sessionId), eq(bookings.status, "confirmed")))
      .limit(1);

    const result = await cancelBooking(booked!.userId, booked!.id);
    expect(result.promotedSomeone).toBe(true);

    expect(await confirmedCount(sessionId)).toBe(10);
    expect(await waitlistOrder(sessionId)).toHaveLength(39);

    const [promoted] = await db
      .select({ status: bookings.status })
      .from(bookings)
      .where(and(eq(bookings.sessionId, sessionId), eq(bookings.userId, firstInLine!)));
    expect(promoted?.status).toBe("confirmed");
  });

  it("canceling the same booking twice at once frees one spot only", async () => {
    const [booked] = await db
      .select({ id: bookings.id, userId: bookings.userId })
      .from(bookings)
      .where(and(eq(bookings.sessionId, sessionId), eq(bookings.status, "confirmed")))
      .limit(1);

    const results = await Promise.allSettled([
      cancelBooking(booked!.userId, booked!.id),
      cancelBooking(booked!.userId, booked!.id),
    ]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await confirmedCount(sessionId)).toBe(10);
    expect(await waitlistOrder(sessionId)).toHaveLength(38);
  });
});

describe("booking rules", () => {
  async function expectCode(promise: Promise<unknown>, code: string) {
    await expect(promise).rejects.toSatisfy((err: unknown) => err instanceof AppError && err.code === code);
  }

  it("requires an active membership", async () => {
    const [member] = await createMembers(`${runId}-nomem`, 1); // no subscription
    const { cls, sessions } = await createClassWithSessions(`${runId}-nomem`, {
      capacity: 5,
      startsInHours: 72,
    });
    created.userIds.push(member!);
    created.classIds.push(cls.id);

    await expectCode(bookSession({ id: member! }, sessions[0]!.id), "MEMBERSHIP_REQUIRED");
  });

  it("enforces the plan's classes-per-month limit", async () => {
    const plan = await createPlan(`${runId}-lim`, 1); // one class per month
    const [member] = await createMembers(`${runId}-lim`, 1, plan.id);
    // Two sessions at exactly the same time, so they always fall in the same calendar month
    const { cls, sessions } = await createClassWithSessions(`${runId}-lim`, {
      capacity: 5,
      startsInHours: 72,
      sessions: 2,
    });
    created.planIds.push(plan.id);
    created.userIds.push(member!);
    created.classIds.push(cls.id);

    const first = await bookSession({ id: member! }, sessions[0]!.id);
    expect(first.outcome).toBe("booked");
    await expectCode(bookSession({ id: member! }, sessions[1]!.id), "CLASS_LIMIT_REACHED");
  });

  it("does not allow canceling within 2 hours of the start", async () => {
    const plan = await createPlan(`${runId}-cut`);
    const [member] = await createMembers(`${runId}-cut`, 1, plan.id);
    const { cls, sessions } = await createClassWithSessions(`${runId}-cut`, {
      capacity: 5,
      startsInHours: 1, // starts in one hour
    });
    created.planIds.push(plan.id);
    created.userIds.push(member!);
    created.classIds.push(cls.id);

    const booked = await bookSession({ id: member! }, sessions[0]!.id);
    if (booked.outcome !== "booked") throw new Error("expected a booking");

    await expect(cancelBooking(member!, booked.bookingId)).rejects.toBeInstanceOf(AppError);
    expect(await confirmedCount(sessions[0]!.id)).toBe(1);
  });

  it("does not allow booking a class that has already started", async () => {
    const plan = await createPlan(`${runId}-past`);
    const [member] = await createMembers(`${runId}-past`, 1, plan.id);
    const { cls, sessions } = await createClassWithSessions(`${runId}-past`, {
      capacity: 5,
      startsInHours: -1, // started an hour ago
    });
    created.planIds.push(plan.id);
    created.userIds.push(member!);
    created.classIds.push(cls.id);

    await expect(bookSession({ id: member! }, sessions[0]!.id)).rejects.toBeInstanceOf(AppError);
  });
});
