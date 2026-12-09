import { Hono } from "hono";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { requireRole } from "../../middleware/roles";

// Day 2: only a ping route so we can prove the role guard works.
// The real admin endpoints are added on Day 7.
export const adminRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .use(requireRole("admin"))
  .get("/ping", (c) => c.json({ data: { ok: true, admin: c.get("user").email } }));
