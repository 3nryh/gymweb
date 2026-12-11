import { Hono } from "hono";
import { validate } from "../../lib/validate";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { idParamSchema, subscribeSchema } from "./schemas";
import {
  cancelSubscription,
  changePlan,
  getCurrentSubscription,
  renewSubscription,
  resumeSubscription,
  subscribe,
} from "./service";

export const subscriptionsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)

  .get("/current", async (c) => {
    return c.json({ data: await getCurrentSubscription(c.get("user").id) });
  })

  .post("/", validate("json", subscribeSchema), async (c) => {
    const { planId } = c.req.valid("json");
    const user = c.get("user");
    return c.json({ data: await subscribe({ id: user.id, email: user.email }, planId) });
  })

  .post(
    "/:id/upgrade",
    validate("param", idParamSchema),
    validate("json", subscribeSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const { planId } = c.req.valid("json");
      const user = c.get("user");
      return c.json({ data: await changePlan({ id: user.id, email: user.email }, id, planId) });
    },
  )

  .post("/:id/renew", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    const user = c.get("user");
    return c.json({ data: await renewSubscription({ id: user.id, email: user.email }, id) });
  })

  .post("/:id/cancel", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    return c.json({ data: await cancelSubscription(c.get("user").id, id) });
  })

  .post("/:id/resume", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    return c.json({ data: await resumeSubscription(c.get("user").id, id) });
  });
