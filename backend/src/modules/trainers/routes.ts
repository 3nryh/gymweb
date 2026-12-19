import { Hono } from "hono";
import { validate } from "../../lib/validate";
import { idParamSchema } from "./schemas";
import { getTrainer, listTrainers } from "./service";

// Public: trainer profiles are not sensitive and can be shown on the marketing pages.
export const trainersRoutes = new Hono()
  .get("/", async (c) => c.json({ data: await listTrainers() }))
  .get("/:id", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    return c.json({ data: await getTrainer(id) });
  });
