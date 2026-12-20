import { desc, count, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db/client";
import { auditLogs, user } from "../../db/schema";
import { pageMeta, parsePagination } from "../../lib/pagination";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { pagedQuery } from "./common";

/** Anything with an insert method: the normal db or a transaction. */
type Writer = Pick<typeof db, "insert">;

export type AuditInput = {
  actorId: string;
  /** e.g. "member.suspend", "session.cancel" */
  action: string;
  entity: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
};

/**
 * Writes one audit row. Call it INSIDE the same transaction as the change it describes, so the
 * log and the change succeed or fail together.
 */
export async function recordAudit(writer: Writer, input: AuditInput): Promise<void> {
  await writer.insert(auditLogs).values({
    actorId: input.actorId,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId ?? null,
    meta: input.meta ?? null,
  });
}

export const adminAuditRoutes = new Hono<AuthEnv>().get("/", validate("query", pagedQuery), async (c) => {
  const p = parsePagination(c.req.valid("query"), { pageSize: 20, maxPageSize: 100 });

  const [total] = await db.select({ value: count() }).from(auditLogs);
  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entity: auditLogs.entity,
      entityId: auditLogs.entityId,
      meta: auditLogs.meta,
      createdAt: auditLogs.createdAt,
      actorName: user.name,
      actorEmail: user.email,
    })
    .from(auditLogs)
    .leftJoin(user, eq(auditLogs.actorId, user.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(p.pageSize)
    .offset(p.offset);

  return c.json({ data: rows, meta: pageMeta(total?.value ?? 0, p) });
});
