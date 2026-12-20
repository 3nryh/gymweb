import { Hono } from "hono";
import { parsePagination } from "../../lib/pagination";
import { validate } from "../../lib/validate";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import {
  exerciseQuerySchema,
  historyQuerySchema,
  idParamSchema,
  logWorkoutSchema,
  progressQuerySchema,
} from "./schemas";
import {
  deleteWorkout,
  getExerciseProgress,
  getPersonalRecords,
  getWorkoutSummary,
  listExercises,
  listWorkouts,
  logWorkout,
} from "./service";

export const exercisesRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get("/", validate("query", exerciseQuerySchema), async (c) => {
    return c.json({ data: await listExercises(c.req.valid("query")) });
  });

export const workoutsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)

  .get("/prs", async (c) => {
    return c.json({ data: await getPersonalRecords(c.get("user").id) });
  })

  .get("/summary", async (c) => {
    return c.json({ data: await getWorkoutSummary(c.get("user").id) });
  })

  .get("/progress", validate("query", progressQuerySchema), async (c) => {
    const { exerciseId } = c.req.valid("query");
    return c.json({ data: await getExerciseProgress(c.get("user").id, exerciseId) });
  })

  .get("/", validate("query", historyQuerySchema), async (c) => {
    const q = c.req.valid("query");
    const p = parsePagination(q, { pageSize: 10, maxPageSize: 50 });
    const { rows, meta } = await listWorkouts(c.get("user").id, p, q.exerciseId);
    return c.json({ data: rows, meta });
  })

  .post("/", validate("json", logWorkoutSchema), async (c) => {
    return c.json({ data: await logWorkout(c.get("user").id, c.req.valid("json")) });
  })

  .delete("/:id", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    return c.json({ data: await deleteWorkout(c.get("user").id, id) });
  });
