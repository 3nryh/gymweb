/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map/tx callbacks need explicit any */
import { and, count, desc, eq, gt, ilike, inArray, isNull, lt, or, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { membershipPlans, session as sessionTable, subscriptions, user } from "../../db/schema";
import { ForbiddenError, NotFoundError, ConflictError } from "../../lib/errors";
import { pageMeta, parsePagination } from "../../lib/pagination";
import { likePattern } from "../../lib/search";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { recordAudit } from "./audit";
import { oneOf, pagedQuery, userIdParam } from "./common";

const ROLES = ["member", "trainer", "admin"] as const;
const STATUSES = ["active", "suspended"] as const;

const listQuery = pagedQuery.extend({
  q: z.string().max(100).optional(),
  role: z.string().max(20).optional(),
  status: z.string().max(20).optional(),
  includeDeleted: z.enum(["true", "false"]).optional(),
});

const patchSchema = z
  .object({
    status: z.enum(STATUSES).optional(),
    role: z.enum(ROLES).optional(),
  })
  .refine((v) => v.status !== undefined || v.role !== undefined, { message: "Nothing to change" });

export const adminMembersRoutes = new Hono<AuthEnv>()
  .get("/", validate("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const p = parsePagination(q, { pageSize: 20, maxPageSize: 100 });
    const role = oneOf(q.role, ROLES, "role");
    const status = oneOf(q.status, STATUSES, "status");

    const conditions: SQL[] = [];
    if (q.q?.trim()) {
      const pattern = likePattern(q.q);
      const search = or(ilike(user.name, pattern), ilike(user.email, pattern));
      if (search) conditions.push(search);
    }
    if (role) conditions.push(eq(user.role, role));
    if (status) conditions.push(eq(user.status, status));
    // Exclude soft-deleted members unless explicitly requested.
    if (q.includeDeleted !== "true") conditions.push(isNull(user.deletedAt));
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [total] = await db.select({ value: count() }).from(user).where(where);

    const rows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(where)
      .orderBy(desc(user.createdAt))
      .limit(p.pageSize)
      .offset(p.offset);

    // Each member's current plan (if any)
    const planByUser = new Map<string, { name: string; status: string; periodEnd: Date | null }>();
    if (rows.length > 0) {
      const live = await db
        .select({
          userId: subscriptions.userId,
          status: subscriptions.status,
          periodEnd: subscriptions.currentPeriodEnd,
          planName: membershipPlans.name,
        })
        .from(subscriptions)
        .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
        .where(
          and(
            inArray(subscriptions.userId, rows.map((r: any) => r.id)),
            inArray(subscriptions.status, ["active", "past_due"]),
            gt(subscriptions.currentPeriodEnd, new Date()),
          ),
        )
        .orderBy(desc(subscriptions.createdAt));

      for (const s of live) {
        if (!planByUser.has(s.userId)) {
          planByUser.set(s.userId, { name: s.planName, status: s.status, periodEnd: s.periodEnd });
        }
      }
    }

    return c.json({
      data: rows.map((r: any) => ({ ...r, plan: planByUser.get(r.id) ?? null })),
      meta: pageMeta(total?.value ?? 0, p),
    });
  })

  .patch("/:id", validate("param", userIdParam), validate("json", patchSchema), async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const actor = c.get("user");

    // Stops an admin locking themselves (or the only admin) out
    if (id === actor.id) {
      throw new ForbiddenError("You cannot change your own role or status");
    }

    const updated = await db.transaction(async (tx: any) => {
      const [target] = await tx.select().from(user).where(eq(user.id, id)).limit(1);
      if (!target) throw new NotFoundError("Member not found");

      const changes: { status?: (typeof STATUSES)[number]; role?: (typeof ROLES)[number] } = {};
      if (body.status && body.status !== target.status) changes.status = body.status;
      if (body.role && body.role !== target.role) changes.role = body.role;

      if (Object.keys(changes).length === 0) return target;

      const [row] = await tx
        .update(user)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(user.id, id))
        .returning();
      if (!row) throw new NotFoundError("Member not found");

      if (changes.status === "suspended") {
        // Sign them out everywhere. They also cannot start a new session while suspended.
        await tx.delete(sessionTable).where(eq(sessionTable.userId, id));
        await recordAudit(tx, {
          actorId: actor.id,
          action: "member.suspend",
          entity: "user",
          entityId: id,
          meta: { email: target.email },
        });
      }
      if (changes.status === "active") {
        await recordAudit(tx, {
          actorId: actor.id,
          action: "member.reactivate",
          entity: "user",
          entityId: id,
          meta: { email: target.email },
        });
      }
      if (changes.role) {
        await recordAudit(tx, {
          actorId: actor.id,
          action: "member.role_change",
          entity: "user",
          entityId: id,
          meta: { email: target.email, from: target.role, to: changes.role },
        });
      }
      return row;
    });

    return c.json({
      data: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        status: updated.status,
      },
    });
  })

  /** Soft-delete a member: suspend + set deletedAt (undoable for 3 days). */
  .delete("/:id", validate("param", userIdParam), async (c) => {
    const { id } = c.req.valid("param");
    const actor = c.get("user");

    if (id === actor.id) throw new ForbiddenError("You cannot delete your own account");

    const [target] = await db.select().from(user).where(eq(user.id, id)).limit(1);
    if (!target) throw new NotFoundError("Member not found");
    if (target.deletedAt) return c.json({ deleted: true, deletedAt: target.deletedAt });

    const now = new Date();
    await db.transaction(async (tx: any) => {
      const [row] = await tx
        .update(user)
        .set({ status: "suspended", deletedAt: now, updatedAt: now })
        .where(eq(user.id, id))
        .returning();
      if (!row) throw new NotFoundError("Member not found");

      await tx.delete(sessionTable).where(eq(sessionTable.userId, id));
      await recordAudit(tx, {
        actorId: actor.id,
        action: "member.delete",
        entity: "user",
        entityId: id,
        meta: { email: target.email },
      });
    });

    return c.json({ deleted: true, deletedAt: now });
  })

  /** Restore a soft-deleted member within the undo window. */
  .post("/:id/restore", validate("param", userIdParam), async (c) => {
    const { id } = c.req.valid("param");
    const actor = c.get("user");

    const [target] = await db.select().from(user).where(eq(user.id, id)).limit(1);
    if (!target) throw new NotFoundError("Member not found");
    if (!target.deletedAt) throw new ConflictError("Member is not deleted");

    await db.transaction(async (tx: any) => {
      const [row] = await tx
        .update(user)
        .set({ status: "active", deletedAt: null, updatedAt: new Date() })
        .where(eq(user.id, id))
        .returning();
      if (!row) throw new NotFoundError("Member not found");

      await recordAudit(tx, {
        actorId: actor.id,
        action: "member.restore",
        entity: "user",
        entityId: id,
        meta: { email: target.email },
      });
    });

    return c.json({ restored: true });
  });

/** Hard-remove soft-deleted members older than the undo window (default 3 days). */
export async function purgeDeletedMembers(olderThanDays = 3): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
  const rows = await db.delete(user).where(lt(user.deletedAt, cutoff)).returning({ id: user.id });
  return rows.length;
}
