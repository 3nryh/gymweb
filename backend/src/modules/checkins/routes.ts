import { Hono } from "hono";
import { parsePagination } from "../../lib/pagination";
import { validate } from "../../lib/validate";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { checkInSchema, historyQuerySchema } from "./schemas";
import { checkIn, getCheckInSummary, listCheckIns } from "./service";

export const checkinsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)

  .get("/summary", async (c) => {
    return c.json({ data: await getCheckInSummary(c.get("user").id) });
  })

  .get("/", validate("query", historyQuerySchema), async (c) => {
    const p = parsePagination(c.req.valid("query"), { pageSize: 10, maxPageSize: 50 });
    const { rows, meta } = await listCheckIns(c.get("user").id, p);
    return c.json({ data: rows, meta });
  })

  .post("/", validate("json", checkInSchema), async (c) => {
    const { code } = c.req.valid("json");
    return c.json({ data: await checkIn(c.get("user").id, code) });
  });
