import { Hono } from "hono";
import { BadRequestError } from "../../lib/errors";
import { validate } from "../../lib/validate";
import { DAY_MS } from "../../lib/time";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { classListQuerySchema, idParamSchema, sessionListQuerySchema } from "./schemas";
import { getClassDetail, listClasses, listSessions } from "./service";

const MAX_RANGE_DAYS = 62;

function parseDate(value: string | undefined, fallback: Date, label: string): Date {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new BadRequestError(`"${label}" is not a valid date`);
  return date;
}

export const classesRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get("/", validate("query", classListQuerySchema), async (c) => {
    return c.json({ data: await listClasses(c.req.valid("query")) });
  })
  .get("/:id", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    return c.json({ data: await getClassDetail(c.get("user").id, id) });
  });

export const sessionsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get("/", validate("query", sessionListQuerySchema), async (c) => {
    const q = c.req.valid("query");
    const now = new Date();
    const from = parseDate(q.from, now, "from");
    const to = parseDate(q.to, new Date(from.getTime() + 14 * DAY_MS), "to");

    if (to <= from) throw new BadRequestError('"to" must be after "from"');
    if (to.getTime() - from.getTime() > MAX_RANGE_DAYS * DAY_MS) {
      throw new BadRequestError(`Please ask for at most ${MAX_RANGE_DAYS} days at a time`);
    }

    const data = await listSessions(c.get("user").id, {
      from,
      to,
      classId: q.classId,
      muscle: q.muscle,
      difficulty: q.difficulty,
      trainerId: q.trainerId,
    });
    return c.json({ data });
  });
