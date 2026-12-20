import { and, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { contactMessages, user } from "../../db/schema";
import { logger } from "../../lib/logger";
import { createNotification } from "../notifications/service";
import type { ContactInput } from "./schemas";

export async function submitContactMessage(input: Pick<ContactInput, "name" | "email" | "message">) {
  const [row] = await db
    .insert(contactMessages)
    .values({ name: input.name, email: input.email, message: input.message })
    .returning({ id: contactMessages.id });
  if (!row) throw new Error("Could not save message");

  // Let the admins know (best effort: the visitor's message is already saved)
  try {
    const admins = await db
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.status, "active")));

    const preview = input.message.length > 80 ? `${input.message.slice(0, 80)}...` : input.message;
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: "contact_message",
        title: "New contact message",
        body: `${input.name} wrote: ${preview}`,
        dedupeKey: `contact:${row.id}`,
      });
    }
  } catch (err) {
    logger.error("Could not notify admins about a contact message", err);
  }

  return row.id;
}
