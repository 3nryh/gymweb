import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { bearer } from "better-auth/plugins";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import * as schema from "../db/schema";
import { env } from "../env";
import { sendPasswordResetEmail, sendVerificationEmail } from "./email";
import { logger } from "./logger";

const isDev = env.NODE_ENV !== "production";

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  // Origins allowed as redirect targets (callbackURL / redirectTo)
  trustedOrigins: [env.FRONTEND_URL],

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Users cannot sign in until they click the link in their verification email.
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url, token }) => {
      if (isDev) logger.debug(`[dev only] password reset url: ${url} (token: ${token})`);
      logger.info(`Sending password reset email to ${user.email}`);
      void sendPasswordResetEmail(user.email, user.name, url);
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true, // an unverified user who tries to sign in gets a fresh link
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      if (isDev) logger.debug(`[dev only] verification url: ${url}`);
      logger.info(`Sending verification email to ${user.email}`);
      void sendVerificationEmail(user.email, user.name, url);
    },
  },

  user: {
    additionalFields: {
      // input: false means a client can never set these when signing up or updating a profile.
      role: { type: "string", required: false, defaultValue: "member", input: false },
      status: { type: "string", required: false, defaultValue: "active", input: false },
    },
  },

  // The bearer plugin lets the API accept "Authorization: Bearer <token>" (no cookies needed).
  // After sign-in the token is returned in the "set-auth-token" response header.
  plugins: [bearer()],

  databaseHooks: {
    session: {
      create: {
        // Suspended users cannot start a new session.
        before: async (newSession) => {
          const [row] = await db
            .select({ status: schema.user.status })
            .from(schema.user)
            .where(eq(schema.user.id, newSession.userId))
            .limit(1);
          if (row?.status === "suspended") {
            throw new APIError("FORBIDDEN", { message: "Your account is suspended" });
          }
        },
      },
    },
  },
});

export type Auth = typeof auth;
