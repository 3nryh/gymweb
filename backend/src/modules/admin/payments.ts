import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { membershipPlans, payments, subscriptions, user } from "../../db/schema";
import { pageMeta, parsePagination } from "../../lib/pagination";
import { likePattern } from "../../lib/search";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { oneOf, pagedQuery } from "./common";

const STATUSES = ["pending", "succeeded", "failed"] as const;

const listQuery = pagedQuery.extend({
  status: z.string().max(20).optional(),
  q: z.string().max(100).optional(),
});

// Read-only: money movements are never edited by hand.
export const adminPaymentsRoutes = new Hono<AuthEnv>().get("/", validate("query", listQuery), async (c) => {
  const q = c.req.valid("query");
  const p = parsePagination(q, { pageSize: 20, maxPageSize: 100 });
  const status = oneOf(q.status, STATUSES, "status");

  const conditions: SQL[] = [];
  if (status) conditions.push(eq(payments.status, status));
  if (q.q?.trim()) {
    const pattern = likePattern(q.q);
    const search = or(
      ilike(user.name, pattern),
      ilike(user.email, pattern),
      ilike(payments.providerReference, pattern),
    );
    if (search) conditions.push(search);
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const base = db
    .select({
      id: payments.id,
      reference: payments.providerReference,
      status: payments.status,
      provider: payments.provider,
      amountMinor: payments.amountMinor,
      currency: payments.currency,
      createdAt: payments.createdAt,
      planName: membershipPlans.name,
      userName: user.name,
      userEmail: user.email,
    })
    .from(payments)
    .innerJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
    .innerJoin(membershipPlans, eq(subscriptions.planId, membershipPlans.id))
    .innerJoin(user, eq(payments.userId, user.id))
    .where(where);

  const [total] = await db
    .select({ value: count() })
    .from(payments)
    .innerJoin(user, eq(payments.userId, user.id))
    .where(where);

  const rows = await base.orderBy(desc(payments.createdAt)).limit(p.pageSize).offset(p.offset);

  return c.json({ data: rows, meta: pageMeta(total?.value ?? 0, p) });
});
