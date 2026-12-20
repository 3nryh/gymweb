import { and, count, gte, lt } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db/client";
import { checkIns } from "../../db/schema";
import { env } from "../../env";
import { checkInCodeFor } from "../../lib/checkinCode";
import { gymDayKey, gymDayRange } from "../../lib/time";
import type { AuthEnv } from "../../middleware/auth";

// Today's QR code for the front desk screen, plus how many members have checked in today.
export const adminFrontDeskRoutes = new Hono<AuthEnv>().get("/", async (c) => {
  const now = new Date();
  const day = gymDayKey(now);
  const code = checkInCodeFor(day);
  const range = gymDayRange(now);

  const [today] = await db
    .select({ value: count() })
    .from(checkIns)
    .where(and(gte(checkIns.checkedInAt, range.start), lt(checkIns.checkedInAt, range.end)));

  return c.json({
    data: {
      day,
      code,
      url: `${env.FRONTEND_URL}/app/check-in?code=${encodeURIComponent(code)}`,
      checkInsToday: today?.value ?? 0,
    },
  });
});
