import type { Context } from "hono";
import { env } from "../env";

const firstValue = (header: string | undefined) => header?.split(",")[0]?.trim() || undefined;

/**
 * The visitor's IP address as best we can tell, used to rate limit.
 * The header is chosen with CLIENT_IP_HEADER. Whatever a proxy puts there can be forged if the
 * proxy does not overwrite it, which is why sign-in is ALSO limited per email address.
 */
export function clientIp(c: Context): string {
  const chosen = firstValue(c.req.header(env.CLIENT_IP_HEADER.toLowerCase()));
  if (chosen) return chosen;
  return firstValue(c.req.header("x-forwarded-for")) ?? c.req.header("x-real-ip") ?? "unknown";
}
