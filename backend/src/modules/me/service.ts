import { eq } from "drizzle-orm";
import { db } from "../../db/client";
import { user as userTable } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";
import type { AppUser } from "../../middleware/auth";
import type { UpdateMeInput } from "./schemas";

type PublicUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: string;
  status: string;
  createdAt: Date;
};

export function toPublicUser(u: {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: string;
  status: string;
  createdAt: Date;
}): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    emailVerified: u.emailVerified,
    image: u.image ?? null,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt,
  };
}

export function getMe(user: AppUser): PublicUser {
  return toPublicUser(user);
}

export async function updateMe(userId: string, input: UpdateMeInput): Promise<PublicUser> {
  const [updated] = await db
    .update(userTable)
    .set({ name: input.name, updatedAt: new Date() })
    .where(eq(userTable.id, userId))
    .returning();

  if (!updated) throw new NotFoundError("User not found");
  return toPublicUser(updated);
}
