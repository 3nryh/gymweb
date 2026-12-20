/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so tx callbacks need explicit any */
import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { membershipPlans } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { recordAudit } from "./audit";
import { uuidParam } from "./common";

const planBody = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(500).nullable().optional(),
  // Integer kobo: 1_500_000 = NGN 15,000
  priceMinor: z.number().int().min(100).max(2_000_000_000),
  intervalDays: z.number().int().min(1).max(366),
  classLimitPerMonth: z.number().int().min(1).max(1000).nullable().optional(),
  active: z.boolean().optional(),
});

// Plans are never deleted (payments refer to them). Switch one off with active=false instead.
export const adminPlansRoutes = new Hono<AuthEnv>()
  .get("/", async (c) => {
    const rows = await db.select().from(membershipPlans).orderBy(asc(membershipPlans.priceMinor));
    return c.json({ data: rows });
  })

  .post("/", validate("json", planBody), async (c) => {
    const body = c.req.valid("json");
    const actor = c.get("user");

    const created = await db.transaction(async (tx: any) => {
      const [row] = await tx
        .insert(membershipPlans)
        .values({
          name: body.name,
          description: body.description ?? null,
          priceMinor: body.priceMinor,
          intervalDays: body.intervalDays,
          classLimitPerMonth: body.classLimitPerMonth ?? null,
          active: body.active ?? true,
        })
        .returning({ id: membershipPlans.id, name: membershipPlans.name });
      if (!row) throw new Error("Could not create plan");
      await recordAudit(tx, {
        actorId: actor.id,
        action: "plan.create",
        entity: "plan",
        entityId: row.id,
        meta: { name: row.name },
      });
      return row;
    });
    return c.json({ data: { id: created.id } });
  })

  .patch("/:id", validate("param", uuidParam), validate("json", planBody.partial()), async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const actor = c.get("user");

    await db.transaction(async (tx: any) => {
      const [row] = await tx
        .update(membershipPlans)
        .set({
          ...(body.name !== undefined && { name: body.name }),
          ...(body.description !== undefined && { description: body.description }),
          ...(body.priceMinor !== undefined && { priceMinor: body.priceMinor }),
          ...(body.intervalDays !== undefined && { intervalDays: body.intervalDays }),
          ...(body.classLimitPerMonth !== undefined && { classLimitPerMonth: body.classLimitPerMonth }),
          ...(body.active !== undefined && { active: body.active }),
        })
        .where(eq(membershipPlans.id, id))
        .returning({ id: membershipPlans.id, name: membershipPlans.name });
      if (!row) throw new NotFoundError("Plan not found");
      await recordAudit(tx, {
        actorId: actor.id,
        action: "plan.update",
        entity: "plan",
        entityId: id,
        meta: { name: row.name, fields: Object.keys(body) },
      });
    });
    return c.json({ data: { id, ok: true as const } });
  });
