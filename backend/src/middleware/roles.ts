import { createMiddleware } from "hono/factory";
import { ForbiddenError, UnauthorizedError } from "../lib/errors";
import type { AuthEnv, Role } from "./auth";

/** Use after requireAuth: app.use(requireAuth).use(requireRole("admin")) */
export const requireRole = (...allowed: Role[]) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    const user = c.get("user");
    if (!user) throw new UnauthorizedError();
    if (!allowed.includes(user.role)) throw new ForbiddenError();
    await next();
  });
