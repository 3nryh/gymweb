export const DAY_MS = 24 * 60 * 60 * 1000;

/** The gym's local time zone, used when writing dates into emails and notifications. */
export const GYM_TIME_ZONE = "Africa/Lagos";

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function isPast(date: Date | null | undefined, now: Date = new Date()): boolean {
  return !!date && date.getTime() <= now.getTime();
}

export function formatGymDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: GYM_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatGymDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: GYM_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
