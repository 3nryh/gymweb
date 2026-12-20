import { Hono } from "hono";
import { cors } from "hono/cors";
import { sql } from "drizzle-orm";
import { db } from "./db/client";
import { env } from "./env";
import { auth } from "./lib/auth";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { rateLimit } from "./middleware/rateLimit";
import { requestLogger } from "./middleware/requestLogger";
import { runAllJobs } from "./jobs/runner";
import { safeEqual } from "./lib/safeEqual";
import { adminRoutes } from "./modules/admin/routes";
import { bookingsRoutes } from "./modules/bookings/routes";
import { classesRoutes, sessionsRoutes } from "./modules/classes/routes";
import { checkinsRoutes } from "./modules/checkins/routes";
import { contactRoutes } from "./modules/contact/routes";
import { meRoutes } from "./modules/me/routes";
import { notificationsRoutes } from "./modules/notifications/routes";
import { paymentsRoutes } from "./modules/payments/routes";
import { webhookRoutes } from "./modules/payments/webhook";
import { plansRoutes } from "./modules/plans/routes";
import { subscriptionsRoutes } from "./modules/subscriptions/routes";
import { trainersRoutes } from "./modules/trainers/routes";
import { exercisesRoutes, workoutsRoutes } from "./modules/workouts/routes";

// Strict limits on the endpoints attackers hammer (per IP, in memory).
const authLimiter = rateLimit({ keyPrefix: "auth", windowMs: 15 * 60 * 1000, max: 10 });
const signUpLimiter = rateLimit({ keyPrefix: "signup", windowMs: 60 * 60 * 1000, max: 10 });
const apiLimiter = rateLimit({ keyPrefix: "api", windowMs: 60 * 1000, max: 120 });
const contactLimiter = rateLimit({ keyPrefix: "contact", windowMs: 60 * 60 * 1000, max: 5 });

const app = new Hono()
  .use(requestLogger)

  // CORS: only our own frontend may call the API from a browser.
  // "set-auth-token" must be exposed so the frontend can read the bearer token after sign-in.
  .use(
    "*",
    cors({
      origin: env.FRONTEND_URL,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      exposeHeaders: ["set-auth-token"],
      credentials: true,
      maxAge: 600,
    }),
  )

  .get("/health", async (c) => {
    try {
      await db.execute(sql`select 1`);
      return c.json({ status: "ok", db: "up", time: new Date().toISOString() });
    } catch (err) {
      console.error("Health check: database unreachable", err);
      return c.json({ status: "degraded", db: "down", time: new Date().toISOString() }, 503);
    }
  })

  // Rate limits must be registered BEFORE the Better Auth handler below.
  .use("/api/auth/sign-in/*", authLimiter)
  .use("/api/auth/request-password-reset", authLimiter)
  .use("/api/auth/forget-password", authLimiter)
  .use("/api/auth/reset-password", authLimiter)
  .use("/api/auth/reset-password/*", authLimiter)
  .use("/api/auth/send-verification-email", authLimiter)
  .use("/api/auth/sign-up/*", signUpLimiter)

  // Better Auth owns everything under /api/auth (sign-up, sign-in, sign-out, reset, verify...)
  .all("/api/auth/*", (c) => auth.handler(c.req.raw))

  // Called by the scheduled GitHub workflow (and by hand when testing). Protected by a shared secret.
  .post("/internal/jobs/run", async (c) => {
    if (!env.JOBS_SECRET) {
      return c.json({ error: { code: "JOBS_DISABLED", message: "Jobs are not configured" } }, 503);
    }
    const provided = c.req.header("x-jobs-secret") ?? "";
    if (!safeEqual(provided, env.JOBS_SECRET)) {
      return c.json({ error: { code: "UNAUTHORIZED", message: "Invalid jobs secret" } }, 401);
    }
    const summary = await runAllJobs();
    return c.json(summary, summary.failedJobs.length > 0 ? 500 : 200);
  })

  // Payment provider callbacks (signature-checked inside, no login)
  .route("/webhooks", webhookRoutes)

  // Our own API
  .use("/v1/*", apiLimiter)
  .use("/v1/contact", contactLimiter)
  .route("/v1/contact", contactRoutes)
  .route("/v1/me", meRoutes)
  .route("/v1/plans", plansRoutes)
  .route("/v1/subscriptions", subscriptionsRoutes)
  .route("/v1/payments", paymentsRoutes)
  .route("/v1/trainers", trainersRoutes)
  .route("/v1/classes", classesRoutes)
  .route("/v1/sessions", sessionsRoutes)
  .route("/v1/bookings", bookingsRoutes)
  .route("/v1/notifications", notificationsRoutes)
  .route("/v1/checkins", checkinsRoutes)
  .route("/v1/exercises", exercisesRoutes)
  .route("/v1/workouts", workoutsRoutes)
  .route("/v1/admin", adminRoutes);

app.onError(errorHandler);
app.notFound(notFoundHandler);

// The frontend imports this type (type-only) to get a fully typed API client.
export type AppType = typeof app;
export default app;
