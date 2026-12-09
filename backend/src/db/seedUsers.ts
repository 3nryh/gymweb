import { eq } from "drizzle-orm";
import { auth } from "../lib/auth";
import { env } from "../env";
import { logger } from "../lib/logger";
import { db, pool } from "./client";
import { user } from "./schema";

/**
 * Creates the first users through Better Auth (so passwords are hashed the right way),
 * then marks them verified and sets their role directly in the database.
 *
 * Development: admin, trainer and member demo accounts.
 * Production: only the admin, and SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD are required.
 */

type SeedUser = { name: string; email: string; password: string; role: "admin" | "trainer" | "member" };

const isProd = env.NODE_ENV === "production";
const adminEmail = process.env.SEED_ADMIN_EMAIL;
const adminPassword = process.env.SEED_ADMIN_PASSWORD;

if (isProd && (!adminEmail || !adminPassword)) {
  throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to seed users in production.");
}

const seedUsers: SeedUser[] = [
  {
    name: "Admin User",
    email: (adminEmail ?? "admin@gym.test").toLowerCase(),
    password: adminPassword ?? "Admin12345!",
    role: "admin",
  },
  ...(isProd
    ? []
    : ([
        { name: "Demo Trainer", email: "trainer@gym.test", password: "Trainer12345!", role: "trainer" },
        { name: "Demo Member", email: "member@gym.test", password: "Member12345!", role: "member" },
      ] as SeedUser[])),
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

    logger.info(`Created ${u.role}: ${u.email}`);
  }

  if (!isProd) {
    logger.info("Dev logins: admin@gym.test / Admin12345!  |  member@gym.test / Member12345!");
  }
}

main()
  .catch((err) => {
    logger.error("Seeding users failed", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
