import { Hono } from "hono";
import { validate } from "../../lib/validate";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import { bookSchema, idParamSchema, sessionParamSchema } from "./schemas";
import { bookSession, cancelBooking, leaveWaitlist, listMyBookings } from "./service";

export const bookingsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)

  // { upcoming, waitlist, past }
  .get("/", async (c) => {
    return c.json({ data: await listMyBookings(c.get("user").id) });
  })

  // Book a spot, or join the waitlist if the class is full
  .post("/", validate("json", bookSchema), async (c) => {
    const { sessionId } = c.req.valid("json");
    return c.json({ data: await bookSession({ id: c.get("user").id }, sessionId) });
  })

  .delete("/waitlist/:sessionId", validate("param", sessionParamSchema), async (c) => {
    const { sessionId } = c.req.valid("param");
    return c.json({ data: await leaveWaitlist(c.get("user").id, sessionId) });
  })

  .delete("/:id", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    return c.json({ data: await cancelBooking(c.get("user").id, id) });
  });
