import { db } from "../../db/client";
import { notifications } from "../../db/schema";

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
