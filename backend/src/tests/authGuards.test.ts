import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import app from "../app";
import { db, pool } from "../db/client";
import { notifications } from "../db/schema";
import { NotFoundError } from "../lib/errors";
import { checkIn } from "../modules/checkins/service";
import { cancelBooking, bookSession } from "../modules/bookings/service";
import { createNotification, markRead } from "../modules/notifications/service";
import { confirmMockPayment, getPaymentByReference } from "../modules/payments/service";
import { subscribe } from "../modules/subscriptions/service";
import { deleteWorkout, logWorkout } from "../modules/workouts/service";
import { errorHandler } from "../middleware/error";
import type { AppUser, AuthEnv, Role } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import {
  cleanup,
  createClassWithSessions,
  createExercise,
  createMembers,
  createPlan,
  newRunId,
} from "./helpers";

const runId = newRunId();
const created = {
  userIds: [] as string[],
  classIds: [] as string[],
  planIds: [] as string[],
  exerciseIds: [] as string[],
};

afterAll(async () => {
  await cleanup(created);
  await pool.end();
});

// ---------------------------------------------------------------------------
// Who may call what (through the real app, with no login)
// ---------------------------------------------------------------------------

describe("endpoints that need a login", () => {
  const protectedRoutes: Array<[string, string]> = [
    ["GET", "/v1/me"],
    ["GET", "/v1/bookings"],
    ["POST", "/v1/bookings"],
    ["GET", "/v1/payments"],
    ["GET", "/v1/subscriptions/current"],
    ["GET", "/v1/notifications"],
    ["GET", "/v1/workouts"],
    ["POST", "/v1/workouts"],
    ["GET", "/v1/checkins/summary"],
    ["POST", "/v1/checkins"],
    ["GET", "/v1/classes"],
    ["GET", "/v1/admin/ping"],
    ["GET", "/v1/admin/stats"],
    ["GET", "/v1/admin/members"],
    ["PATCH", "/v1/admin/members/someone"],
  ];

  it.each(protectedRoutes)("%s %s returns 401 without a login", async (method, path) => {
    const res = await app.request(path, { method });
    expect(res.status).toBe(401);
  });
});

describe("public endpoints and basic protections", () => {
  it("the health check works and the API sends security headers", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("the plans list is public", async () => {
    const res = await app.request("/v1/plans");
    expect(res.status).toBe(200);
  });

  it("the jobs endpoint refuses callers without the right secret", async () => {
    const missing = await app.request("/internal/jobs/run", { method: "POST" });
    const wrong = await app.request("/internal/jobs/run", {
      method: "POST",
      headers: { "x-jobs-secret": "definitely-not-the-secret" },
    });
    // 401 when JOBS_SECRET is set, 503 when jobs are switched off. Never 200.
    expect([401, 503]).toContain(missing.status);
    expect([401, 503]).toContain(wrong.status);
  });

  it("a payment webhook with a bad signature is rejected", async () => {
    const res = await app.request("/webhooks/paystack", {
      method: "POST",
      headers: { "content-type": "application/json", "x-paystack-signature": "not-a-real-signature" },
      body: JSON.stringify({ event: "charge.success", data: { reference: "gym-fake" } }),
    });
    expect(res.status).toBe(401);
  });

  it("oversized request bodies are refused", async () => {
    const res = await app.request("/v1/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Big", email: "big@test.local", message: "x".repeat(200_000) }),
    });
    expect(res.status).toBe(413);
  });
});

// ---------------------------------------------------------------------------
// Role checks, tested on a tiny app with a pretend login
// ---------------------------------------------------------------------------

function appWithRole(role: Role | null) {
  const a = new Hono<AuthEnv>();
  a.use(
    createMiddleware<AuthEnv>(async (c, next) => {
      if (role) c.set("user", { id: "u1", role, status: "active" } as unknown as AppUser);
      await next();
    }),
  );
  a.use(requireRole("admin"));
  a.get("/secret", (c) => c.json({ ok: true }));
  a.onError(errorHandler);
  return a;
}

describe("role guard", () => {
  it("lets admins through", async () => {
    expect((await appWithRole("admin").request("/secret")).status).toBe(200);
  });
  it("blocks members and trainers with 403", async () => {
    expect((await appWithRole("member").request("/secret")).status).toBe(403);
    expect((await appWithRole("trainer").request("/secret")).status).toBe(403);
  });
  it("blocks a request with no user with 401", async () => {
    expect((await appWithRole(null).request("/secret")).status).toBe(401);
  });
});

// ---------------------------------------------------------------------------
// Ownership: one member can never touch another member's data
// ---------------------------------------------------------------------------

describe("ownership", () => {
  const ids = { a: "", b: "" };
  let bookingId = "";
  let paymentReference = "";
  let notificationId = "";
  let workoutId = "";

  it("sets up two members with some data each", async () => {
    const plan = await createPlan(`${runId}-own`, null, { active: true });
    const [a, b] = await createMembers(`${runId}-own`, 2, plan.id);
    ids.a = a!;
    ids.b = b!;

    const { cls, sessions } = await createClassWithSessions(`${runId}-own`, { capacity: 5, startsInHours: 72 });
    const exercise = await createExercise(`${runId}-own`);
    created.planIds.push(plan.id);
    created.userIds.push(a!, b!);
    created.classIds.push(cls.id);
    created.exerciseIds.push(exercise.id);

    const booked = await bookSession({ id: ids.a }, sessions[0]!.id);
    if (booked.outcome !== "booked") throw new Error("expected a booking");
    bookingId = booked.bookingId;

    // A second plan so member A can start a checkout (A is already on `plan`)
    const other = await createPlan(`${runId}-own2`, null, { active: true });
    created.planIds.push(other.id);
    const checkout = await subscribe({ id: ids.b, email: `${runId}-own-1@test.local` }, other.id);
    paymentReference = checkout.reference;

    await createNotification({ userId: ids.a, type: "test", title: "Private" });

    const logged = await logWorkout(ids.a, {
      exerciseId: exercise.id,
      loggedOn: new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }),
      sets: 3,
      reps: 5,
      weightKg: 50,
    });
    workoutId = logged.id;
  });

  it("another member cannot cancel my booking", async () => {
    await expect(cancelBooking(ids.b, bookingId)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("another member cannot see or confirm my payment", async () => {
    await expect(getPaymentByReference(ids.a, paymentReference)).rejects.toBeInstanceOf(NotFoundError);
    await expect(confirmMockPayment(ids.a, paymentReference, "success")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("another member cannot delete my workout", async () => {
    await expect(deleteWorkout(ids.b, workoutId)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("another member cannot mark my notification as read", async () => {
    const [row] = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(eq(notifications.userId, ids.a))
      .limit(1);
    notificationId = row!.id;

    await expect(markRead(ids.b, notificationId)).rejects.toBeInstanceOf(NotFoundError);
    await expect(markRead(ids.a, notificationId)).resolves.toBeTruthy();
  });

  it("a forged check-in code is refused", async () => {
    await expect(checkIn(ids.a, "this-is-not-todays-code")).rejects.toThrow(/not valid today/i);
  });
});
