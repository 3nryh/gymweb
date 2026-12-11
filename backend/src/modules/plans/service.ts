import { asc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { membershipPlans } from "../../db/schema";

export async function listActivePlans() {
  return db
    .select({
      id: membershipPlans.id,
      name: membershipPlans.name,
      description: membershipPlans.description,
      priceMinor: membershipPlans.priceMinor,
      currency: membershipPlans.currency,
      intervalDays: membershipPlans.intervalDays,
      classLimitPerMonth: membershipPlans.classLimitPerMonth,
    })
    .from(membershipPlans)
    .where(eq(membershipPlans.active, true))
    .orderBy(asc(membershipPlans.priceMinor));
}
