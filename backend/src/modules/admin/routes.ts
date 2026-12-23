import { Hono } from "hono";
import { env } from "../../env";
import { clientIp } from "../../lib/clientIp";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { requireRole } from "../../middleware/roles";
import { adminAuditRoutes } from "./audit";
import { adminClassesRoutes } from "./classes";
import { adminFrontDeskRoutes } from "./frontdesk";
import { adminGalleryRoutes } from "./gallery";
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
  // Also shows which IP address the server believes you have (to check the rate limiter's setup)
  .get("/ping", (c) =>
    c.json({
      data: {
        ok: true,
        admin: c.get("user").email,
        network: {
          detectedIp: clientIp(c),
          header: env.CLIENT_IP_HEADER,
          forwardedFor: c.req.header("x-forwarded-for") ?? null,
          cfConnectingIp: c.req.header("cf-connecting-ip") ?? null,
        },
      },
    }),
  )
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
  .route("/gallery", adminGalleryRoutes)
  .route("/audit", adminAuditRoutes);
