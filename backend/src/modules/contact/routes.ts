import { Hono } from "hono";
import { validate } from "../../lib/validate";
import { contactSchema } from "./schemas";
import { submitContactMessage } from "./service";

// Public (no login). Rate limited in app.ts.
export const contactRoutes = new Hono().post("/", validate("json", contactSchema), async (c) => {
  const { website, ...message } = c.req.valid("json");

  // A bot filled in the hidden field: pretend it worked, save nothing
  if (website) return c.json({ data: { received: true as const } });

  await submitContactMessage(message);
  return c.json({ data: { received: true as const } });
});
