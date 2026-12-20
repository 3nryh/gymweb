/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so tx callbacks need explicit any */
import { and, count, desc, eq, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { membershipPlans, subscriptions, user } from "../../db/schema";
import { logger } from "../../lib/logger";
import { ConflictError, NotFoundError } from "../../lib/errors";
import { pageMeta, parsePagination } from "../../lib/pagination";
import { addDays, formatGymDate } from "../../lib/time";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { createNotification } from "../notifications/service";
import { recordAudit } from "./audit";
import { oneOf, pagedQuery, uuidParam } from "./common";

const STATUSES = ["pending", "active", "past_due", "canceled", "expired"] as const;

const listQuery = pagedQuery.extend({ status: z.string().max(20).optional() });

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("extend"), days: z.number().int().min(1).max(90) }),
]);

export const adminSubscriptionsRoutes = new Hono<AuthEnv>()
  .get("/", validate("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const p = parsePagination(q, { pageSize: 20, maxPageSize: 100 });
    const status = oneOf(q.status, STATUSES, "status");

    const conditions: SQL[] = [];
    if (status) conditions.push(eq(subscriptions.status, status));
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [total] = await db.select({ value: count() }).from(subscriptions).where(where);

    const rows = await db
      .select({
        id: subscriptions.id,
        status: subscriptions.status,
        currentPeriodStart: subscriptions.currentPeriodStart,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
        cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
        createdAt: subscriptions.createdAt,
        planName: membershipPlans.name,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
      })
      .from(subscriptions)
      .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
      .innerJoin(user, eq(subscriptions.userId, user.id))
      .where(where)
      .orderBy(desc(subscriptions.createdAt))
      .limit(p.pageSize)
      .offset(p.offset);

    return c.json({ data: rows, meta: pageMeta(total?.value ?? 0, p) });
  })

  .patch("/:id", validate("param", uuidParam), validate("json", actionSchema), async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const actor = c.get("user");

    const outcome = await db.transaction(async (tx: any) => {
      const [sub] = await tx.select().from(subscriptions).where(eq(subscriptions.id, id)).for("update");
      if (!sub) throw new NotFoundError("Subscription not found");

      if (body.action === "cancel") {
        if (!["pending", "active", "past_due"].includes(sub.status)) {
          throw new ConflictError("Only a pending, active or overdue subscription can be canceled");
        }
        await tx
          .update(subscriptions)
          .set({ status: "canceled", cancelAtPeriodEnd: false, updatedAt: new Date() })
          .where(eq(subscriptions.id, id));
        await recordAudit(tx, {
          actorId: actor.id,
          action: "subscription.cancel",
          entity: "subscription",
          entityId: id,
          meta: { userId: sub.userId, previousStatus: sub.status },
        });
        return { userId: sub.userId, message: "Your membership was canceled by the gym." };
      }

      // extend
      if (!["active", "past_due"].includes(sub.status) || !sub.currentPeriodEnd) {
        throw new ConflictError("Only an active membership can be extended");
      }
      const newEnd = addDays(sub.currentPeriodEnd, body.days);
      await tx
        .update(subscriptions)
        .set({ currentPeriodEnd: newEnd, updatedAt: new Date() })
        .where(eq(subscriptions.id, id));
      await recordAudit(tx, {
        actorId: actor.id,
        action: "subscription.extend",
        entity: "subscription",
        entityId: id,
        meta: { userId: sub.userId, days: body.days, newEnd: newEnd.toISOString() },
      });
      return {
        userId: sub.userId,
        message: `Good news: your membership was extended by ${body.days} days. It now runs until ${formatGymDate(newEnd)}.`,
      };
    });

    try {
      await createNotification({
        userId: outcome.userId,
        type: "membership_changed",
        title: "Your membership was updated",
        body: outcome.message,
      });
    } catch (err) {
      logger.error("Could not notify member about subscription change", err);
    }

    return c.json({ data: { id, ok: true as const } });
  });
