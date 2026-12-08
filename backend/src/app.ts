import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { db } from "./db/client";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { requestLogger } from "./middleware/requestLogger";

const app = new Hono()
  .use(requestLogger)
  .get("/health", async (c) => {
    try {
      await db.execute(sql`select 1`);
      return c.json({ status: "ok", db: "up", time: new Date().toISOString() });
    } catch (err) {
      console.error("Health check: database unreachable", err);
      return c.json({ status: "degraded", db: "down", time: new Date().toISOString() }, 503);
    }
  });

app.onError(errorHandler);
app.notFound(notFoundHandler);

// The frontend imports this type (type-only) to get a fully typed API client.
export type AppType = typeof app;
export default app;
