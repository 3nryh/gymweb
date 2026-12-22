/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so tx callbacks need explicit any */
import { and, count, desc, eq, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { contactMessages } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";
import { pageMeta, parsePagination } from "../../lib/pagination";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { recordAudit } from "./audit";
import { oneOf, pagedQuery, uuidParam } from "./common";

const STATUSES = ["new", "read", "resolved"] as const;

const listQuery = pagedQuery.extend({ status: z.string().max(20).optional() });
const patchSchema = z.object({ status: z.enum(STATUSES) });

export const adminMessagesRoutes = new Hono<AuthEnv>()
  .get("/", validate("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const p = parsePagination(q, { pageSize: 20, maxPageSize: 100 });
    const status = oneOf(q.status, STATUSES, "status");

    const conditions: SQL[] = [];
    if (status) conditions.push(eq(contactMessages.status, status));
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [total] = await db.select({ value: count() }).from(contactMessages).where(where);
    const rows = await db
      .select()
      .from(contactMessages)
      .where(where)
      .orderBy(desc(contactMessages.createdAt))
      .limit(p.pageSize)
      .offset(p.offset);

    return c.json({ data: rows, meta: pageMeta(total?.value ?? 0, p) });
  })

  .patch("/:id", validate("param", uuidParam), validate("json", patchSchema), async (c) => {
    const { id } = c.req.valid("param");
    const { status } = c.req.valid("json");
    const actor = c.get("user");

    // No transaction: neon-http (Workers) does not support db.transaction(). The update and audit
    // are two independent writes; if the audit fails the status change still stands.
    const [updated] = await db
      .update(contactMessages)
      .set({ status })
      .where(eq(contactMessages.id, id))
      .returning();
    if (!updated) throw new NotFoundError("Message not found");

    await recordAudit(db, {
      actorId: actor.id,
      action: "message.status",
      entity: "contact_message",
      entityId: id,
      meta: { status },
    });

    return c.json({ data: updated });
  });
