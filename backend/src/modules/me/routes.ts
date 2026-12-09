import { Hono } from "hono";
import { validate } from "../../lib/validate";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { updateMeSchema } from "./schemas";
import { getMe, updateMe } from "./service";

export const meRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get("/", (c) => c.json({ data: getMe(c.get("user")) }))
  .patch("/", validate("json", updateMeSchema), async (c) => {
    const input = c.req.valid("json");
    const updated = await updateMe(c.get("user").id, input);
    return c.json({ data: updated });
  });
