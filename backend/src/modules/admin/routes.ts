import { Hono } from "hono";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { requireRole } from "../../middleware/roles";
import { adminAuditRoutes } from "./audit";
import { adminClassesRoutes } from "./classes";
import { adminFrontDeskRoutes } from "./frontdesk";
import { adminMembersRoutes } from "./members";
import { adminMessagesRoutes } from "./messages";
import { adminPaymentsRoutes } from "./payments";
import { adminPlansRoutes } from "./plans";
import { adminSessionsRoutes } from "./sessions";
import { adminStatsRoutes } from "./stats";
import { adminSubscriptionsRoutes } from "./subscriptions";
import { adminTrainersRoutes } from "./trainers";

// Everything under /v1/admin needs a signed-in admin.
export const adminRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .use(requireRole("admin"))
  .get("/ping", (c) => c.json({ data: { ok: true, admin: c.get("user").email } }))
  .route("/stats", adminStatsRoutes)
  .route("/members", adminMembersRoutes)
  .route("/subscriptions", adminSubscriptionsRoutes)
  .route("/payments", adminPaymentsRoutes)
  .route("/messages", adminMessagesRoutes)
  .route("/classes", adminClassesRoutes)
  .route("/sessions", adminSessionsRoutes)
  .route("/trainers", adminTrainersRoutes)
  .route("/plans", adminPlansRoutes)
  .route("/front-desk", adminFrontDeskRoutes)
  .route("/audit", adminAuditRoutes);
