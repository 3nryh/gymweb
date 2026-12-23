import { eq } from "drizzle-orm";
import { auth } from "../lib/auth";
import { logger } from "../lib/logger";
import { db } from "./client";
import { user } from "./schema";

/**
 * Creates the first users through Better Auth (so passwords are hashed the right way),
 * then marks them verified and sets their role directly in the database.
 *
 * Development: admin, trainer and member demo accounts.
 * Production: only the admin, and SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD are required.
 */

type SeedUser = { name: string; email: string; password: string; role: "admin" | "trainer" | "member" };

const seedUsers: SeedUser[] = [
  {
    name: "HBstudio Admin",
    email: process.env.SEED_ADMIN_EMAIL ?? "henrysmart7878@gmail.com",
    password: process.env.SEED_ADMIN_PASSWORD ?? "tolulope",
    role: "admin",
  },
  {
    name: "HBstudio Manager",
    email: process.env.SEED_MANAGER_EMAIL ?? "admin@hbstudio.com",
    password: process.env.SEED_MANAGER_PASSWORD ?? "Admin12345!",
    role: "admin",
  },
  // No demo trainer/member users in production or development - only admins.
];

async function main() {
  for (const u of seedUsers) {
    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, u.email)).limit(1);
    if (existing) {
      logger.info(`Skipping ${u.email}: already exists`);
      continue;
    }

    await auth.api.signUpEmail({ body: { name: u.name, email: u.email, password: u.password } });

    await db
      .update(user)
      .set({ role: u.role, emailVerified: true, updatedAt: new Date() })
      .where(eq(user.email, u.email));

    logger.info(`Created admin: ${u.email}`);
  }
}

main()
  .catch((err) => {
    logger.error("Seeding users failed", err);
    process.exitCode = 1;
  });
