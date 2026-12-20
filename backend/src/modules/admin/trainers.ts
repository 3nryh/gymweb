/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so tx callbacks need explicit any */
import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { trainers } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { recordAudit } from "./audit";
import { uuidParam } from "./common";

const trainerBody = z.object({
  name: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(1000).nullable().optional(),
  specialties: z.array(z.string().trim().min(1).max(40)).max(10),
  photoUrl: z.string().url().max(500).nullable().optional(),
});

export const adminTrainersRoutes = new Hono<AuthEnv>()
  .get("/", async (c) => {
    const rows = await db
      .select({
        id: trainers.id,
        name: trainers.name,
        bio: trainers.bio,
        specialties: trainers.specialties,
        photoUrl: trainers.photoUrl,
      })
      .from(trainers)
      .orderBy(asc(trainers.name));
    return c.json({ data: rows });
  })

  .post("/", validate("json", trainerBody), async (c) => {
    const body = c.req.valid("json");
    const actor = c.get("user");

    const created = await db.transaction(async (tx: any) => {
      const [row] = await tx
        .insert(trainers)
        .values({
          name: body.name,
          bio: body.bio ?? null,
          specialties: body.specialties,
          photoUrl: body.photoUrl ?? null,
        })
        .returning({ id: trainers.id, name: trainers.name });
      if (!row) throw new Error("Could not create trainer");
      await recordAudit(tx, {
        actorId: actor.id,
        action: "trainer.create",
        entity: "trainer",
        entityId: row.id,
        meta: { name: row.name },
      });
      return row;
    });
    return c.json({ data: { id: created.id } });
  })

  .patch("/:id", validate("param", uuidParam), validate("json", trainerBody.partial()), async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const actor = c.get("user");

    await db.transaction(async (tx: any) => {
      const [row] = await tx
        .update(trainers)
        .set({
          ...(body.name !== undefined && { name: body.name }),
          ...(body.bio !== undefined && { bio: body.bio }),
          ...(body.specialties !== undefined && { specialties: body.specialties }),
          ...(body.photoUrl !== undefined && { photoUrl: body.photoUrl }),
        })
        .where(eq(trainers.id, id))
        .returning({ id: trainers.id, name: trainers.name });
      if (!row) throw new NotFoundError("Trainer not found");
      await recordAudit(tx, {
        actorId: actor.id,
        action: "trainer.update",
        entity: "trainer",
        entityId: id,
        meta: { name: row.name, fields: Object.keys(body) },
      });
    });
    return c.json({ data: { id, ok: true as const } });
  })

  // Classes keep existing without a trainer (their trainer link is cleared)
  .delete("/:id", validate("param", uuidParam), async (c) => {
    const { id } = c.req.valid("param");
    const actor = c.get("user");

    await db.transaction(async (tx: any) => {
      const [row] = await tx
        .delete(trainers)
        .where(eq(trainers.id, id))
        .returning({ id: trainers.id, name: trainers.name });
      if (!row) throw new NotFoundError("Trainer not found");
      await recordAudit(tx, {
        actorId: actor.id,
        action: "trainer.delete",
        entity: "trainer",
        entityId: id,
        meta: { name: row.name },
      });
    });
    return c.json({ data: { id, ok: true as const } });
  });
