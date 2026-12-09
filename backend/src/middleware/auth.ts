import { createMiddleware } from "hono/factory";
import { auth } from "../lib/auth";
import { ForbiddenError, UnauthorizedError } from "../lib/errors";

export type Role = "member" | "trainer" | "admin";

type BaseSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

export type AppUser = Omit<BaseSession["user"], "role" | "status"> & {
  role: Role;
  status: "active" | "suspended";
};

export type AuthEnv = {
  Variables: {
    user: AppUser;
    session: BaseSession["session"];
  };
};

/**
 * Requires a valid session. Works with a cookie or an "Authorization: Bearer <token>" header.
 * Suspended users are rejected even if they still hold a valid session.
 */
export const requireAuth = createMiddleware<AuthEnv>(async (c, next) => {
  const result = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!result) throw new UnauthorizedError();

  const user = result.user as unknown as AppUser;
  if (user.status === "suspended") throw new ForbiddenError("Your account is suspended");

  c.set("user", user);
  c.set("session", result.session);
  await next();
});
