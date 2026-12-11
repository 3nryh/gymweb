import { Hono } from "hono";
import { validate } from "../../lib/validate";
import { requireAuth, type AuthEnv } from "../../middleware/auth";
import {
  confirmMockSchema,
  idParamSchema,
  referenceParamSchema,
  verifySchema,
} from "./schemas";
import {
  confirmMockPayment,
  getPaymentByReference,
  listPayments,
  retryPayment,
  verifyPayment,
} from "./service";

export const paymentsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)

  .get("/", async (c) => {
    return c.json({ data: await listPayments(c.get("user").id) });
  })

  .get("/reference/:reference", validate("param", referenceParamSchema), async (c) => {
    const { reference } = c.req.valid("param");
    return c.json({ data: await getPaymentByReference(c.get("user").id, reference) });
  })

  // Called by the return page after checkout (also our fallback when webhooks cannot reach us)
  .post("/verify", validate("json", verifySchema), async (c) => {
    const { reference } = c.req.valid("json");
    return c.json({ data: await verifyPayment(c.get("user").id, reference) });
  })

  .post("/:id/retry", validate("param", idParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    const user = c.get("user");
    return c.json({ data: await retryPayment({ id: user.id, email: user.email }, id) });
  })

  // Mock provider only
  .post(
    "/mock/:reference/confirm",
    validate("param", referenceParamSchema),
    validate("json", confirmMockSchema),
    async (c) => {
      const { reference } = c.req.valid("param");
      const { outcome } = c.req.valid("json");
      return c.json({ data: await confirmMockPayment(c.get("user").id, reference, outcome) });
    },
  );
