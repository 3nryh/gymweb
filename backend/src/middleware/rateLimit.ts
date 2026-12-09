import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { AppError } from "../lib/errors";

type Options = {
  /** Separate counters per limiter, e.g. "auth" or "api" */
  keyPrefix: string;
  windowMs: number;
  max: number;
};

type Entry = { count: number; resetAt: number };

// In-memory counters: fine for a single instance (our Render free service).
// If the API is ever scaled to several instances, move this to a shared store.
const hits = new Map<string, Entry>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
}, 60_000).unref();

function clientIp(c: Context): string {
  const forwarded = c.req.header("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return c.req.header("x-real-ip") ?? "unknown";
}

export const rateLimit = ({ keyPrefix, windowMs, max }: Options) =>
  createMiddleware(async (c, next) => {
    const key = `${keyPrefix}:${clientIp(c)}`;
    const now = Date.now();

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      c.header("Retry-After", String(retryAfter));
      throw new AppError(429, "RATE_LIMITED", "Too many requests. Please try again later.", {
        retryAfterSeconds: retryAfter,
      });
    }

    await next();
  });
