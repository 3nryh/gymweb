import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { clientIp } from "../lib/clientIp";
import { AppError } from "../lib/errors";

type Options = {
  /** Separate counters per limiter, e.g. "auth" or "api" */
  keyPrefix: string;
  windowMs: number;
  max: number;
  /**
   * What to count by. Default: the visitor's IP address.
   * Return a string to count by something else (for example the email in the request),
   * or null to skip limiting for this request.
   */
  key?: (c: Context) => string | null | Promise<string | null>;
};

type Entry = { count: number; resetAt: number };

// In-memory counters: fine for a single instance (our Render free service).
// If the API is ever scaled to several instances, move this to a shared store.
const hits = new Map<string, Entry>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
}, 60_000).unref();

export const rateLimit = ({ keyPrefix, windowMs, max, key }: Options) =>
  createMiddleware(async (c, next) => {
    const id = key ? await key(c) : clientIp(c);
    if (id === null) {
      await next();
      return;
    }

    const bucket = `${keyPrefix}:${id}`;
    const now = Date.now();

    let entry = hits.get(bucket);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(bucket, entry);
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
