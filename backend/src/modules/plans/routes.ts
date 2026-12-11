import { Hono } from "hono";
import { listActivePlans } from "./service";

// Public: the plans page is visible before signing in.
export const plansRoutes = new Hono().get("/", async (c) => {
  return c.json({ data: await listActivePlans() });
});
