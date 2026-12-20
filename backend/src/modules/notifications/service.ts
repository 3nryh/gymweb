import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "../../db/client";
import { notifications } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";
import { pageMeta, type Pagination } from "../../lib/pagination";

type NewNotification = {
  userId: string;
  type: string;
  title: string;
  body?: string;
  /** Same key for the same user = created only once. Leave out for "always create". */
  dedupeKey?: string;
};

/** Returns true if a new notification was created, false if it already existed (same dedupeKey). */
export async function createNotification(input: NewNotification): Promise<boolean> {
  const inserted = await db
    .insert(notifications)
    .values({
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      dedupeKey: input.dedupeKey ?? null,
    })
    .onConflictDoNothing()
    .returning({ id: notifications.id });

  return inserted.length > 0;
}

// ---------------------------------------------------------------------------
// Reading and marking (for the member's own notifications page)
// ---------------------------------------------------------------------------

export async function listNotifications(userId: string, p: Pagination, onlyUnread: boolean) {
  const where = onlyUnread
    ? and(eq(notifications.userId, userId), isNull(notifications.readAt))
    : eq(notifications.userId, userId);

  const [total] = await db.select({ value: count() }).from(notifications).where(where);

  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      body: notifications.body,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .where(where)
    .orderBy(desc(notifications.createdAt))
    .limit(p.pageSize)
    .offset(p.offset);

  return { rows, meta: pageMeta(total?.value ?? 0, p) };
}

export async function unreadCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return row?.value ?? 0;
}

/** Marking an already-read notification again is fine (it keeps its original read time). */
export async function markRead(userId: string, id: string) {
  const [row] = await db
    .update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .returning({ id: notifications.id });
  if (!row) throw new NotFoundError("Notification not found");
  return { id: row.id };
}

export async function markAllRead(userId: string) {
  const updated = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  return { updated: updated.length };
}
