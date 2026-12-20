import { createHmac } from "node:crypto";
import { env } from "../env";
import { safeEqual } from "./safeEqual";

/**
 * The QR code at the front desk changes every day. It is derived from the date and the server
 * secret, so nothing is stored and yesterday's photo of the code stops working.
 */
export function checkInCodeFor(dayKey: string): string {
  return createHmac("sha256", env.BETTER_AUTH_SECRET).update(`checkin:${dayKey}`).digest("base64url").slice(0, 16);
}

export function isValidCheckInCode(code: string, dayKey: string): boolean {
  return safeEqual(code, checkInCodeFor(dayKey));
}
