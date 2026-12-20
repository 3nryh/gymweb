import { Hono } from "hono";
import { parsePagination } from "../../lib/pagination";
import { validate } from "../../lib/validate";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { idParamSchema, listQuerySchema } from "./schemas";
import { listNotifications, markAllRead, markRead, unreadCount } from "./service";

export const notificationsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)

  .get("/", validate("query", listQuerySchema), async (c) => {
    const q = c.req.valid("query");
    const p = parsePagination(q, { pageSize: 15, maxPageSize: 50 });
    const onlyUnread = q.unread === "1" || q.unread === "true";
    const { rows, meta } = await listNotifications(c.get("user").id, p, onlyUnread);
    return c.json({ data: rows, meta });
  })

  .get("/unread-count", async (c) => {
    return c.json({ data: { count: await unreadCount(c.get("user").id) } });
  })

  .post("/read-all", async (c) => {
    return c.json({ data: await markAllRead(c.get("user").id) });
  })

  .patch("/:id/read", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    return c.json({ data: await markRead(c.get("user").id, id) });
  });
