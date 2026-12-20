/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map/tx callbacks need explicit any */
import { and, asc, count, eq, gt, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { classes, classSessions, trainers } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";
import { MUSCLE_IDS } from "../../lib/muscles";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { recordAudit } from "./audit";
import { uuidParam } from "./common";

const classBody = z.object({
  name: z.string().trim().min(2, "Enter a name").max(100),
  description: z.string().trim().max(1000).nullable().optional(),
  trainerId: z.string().uuid().nullable().optional(),
  defaultCapacity: z.number().int().min(1).max(500),
  muscleGroups: z.array(z.enum(MUSCLE_IDS)).max(MUSCLE_IDS.length),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  active: z.boolean().optional(),
});

const patchBody = classBody.partial();

export const adminClassesRoutes = new Hono<AuthEnv>()
  // All classes, including switched-off ones
  .get("/", async (c) => {
    const rows = await db
      .select({
        id: classes.id,
        name: classes.name,
        description: classes.description,
        difficulty: classes.difficulty,
        muscleGroups: classes.muscleGroups,
        defaultCapacity: classes.defaultCapacity,
        active: classes.active,
        trainerId: classes.trainerId,
        trainerName: trainers.name,
      })
      .from(classes)
      .leftJoin(trainers, eq(classes.trainerId, trainers.id))
      .orderBy(asc(classes.name));

    const upcomingByClass = new Map<string, number>();
    if (rows.length > 0) {
      const counts = await db
        .select({ classId: classSessions.classId, value: count() })
        .from(classSessions)
        .where(
          and(
            inArray(classSessions.classId, rows.map((r: any) => r.id)),
            eq(classSessions.status, "scheduled"),
            gt(classSessions.startsAt, new Date()),
          ),
        )
        .groupBy(classSessions.classId);
      for (const row of counts) upcomingByClass.set(row.classId, row.value);
    }

    return c.json({
      data: rows.map((r: any) => ({ ...r, upcomingSessions: upcomingByClass.get(r.id) ?? 0 })),
    });
  })

  .post("/", validate("json", classBody), async (c) => {
    const body = c.req.valid("json");
    const actor = c.get("user");

    const created = await db.transaction(async (tx: any) => {
      const [row] = await tx
        .insert(classes)
        .values({
          name: body.name,
          description: body.description ?? null,
          trainerId: body.trainerId ?? null,
          defaultCapacity: body.defaultCapacity,
          muscleGroups: body.muscleGroups,
          difficulty: body.difficulty,
          active: body.active ?? true,
        })
        .returning();
      if (!row) throw new Error("Could not create class");
      await recordAudit(tx, {
        actorId: actor.id,
        action: "class.create",
        entity: "class",
        entityId: row.id,
        meta: { name: row.name },
      });
      return row;
    });

    return c.json({ data: { id: created.id } });
  })

  .patch("/:id", validate("param", uuidParam), validate("json", patchBody), async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const actor = c.get("user");

    await db.transaction(async (tx: any) => {
      const [row] = await tx
        .update(classes)
        .set({
          ...(body.name !== undefined && { name: body.name }),
          ...(body.description !== undefined && { description: body.description }),
          ...(body.trainerId !== undefined && { trainerId: body.trainerId }),
          ...(body.defaultCapacity !== undefined && { defaultCapacity: body.defaultCapacity }),
          ...(body.muscleGroups !== undefined && { muscleGroups: body.muscleGroups }),
          ...(body.difficulty !== undefined && { difficulty: body.difficulty }),
          ...(body.active !== undefined && { active: body.active }),
        })
        .where(eq(classes.id, id))
        .returning({ id: classes.id, name: classes.name });
      if (!row) throw new NotFoundError("Class not found");
      await recordAudit(tx, {
        actorId: actor.id,
        action: "class.update",
        entity: "class",
        entityId: id,
        meta: { name: row.name, fields: Object.keys(body) },
      });
    });

    return c.json({ data: { id, ok: true as const } });
  });
