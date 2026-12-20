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

// Africa/Lagos is UTC+1 all year (no daylight saving), so a fixed offset is exact.
const GYM_UTC_OFFSET_MS = 60 * 60 * 1000;

/** Start (inclusive) and end (exclusive) of the gym's calendar month that contains the date. */
export function gymMonthRange(date: Date): { start: Date; end: Date } {
  const local = new Date(date.getTime() + GYM_UTC_OFFSET_MS);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  return {
    start: new Date(Date.UTC(year, month, 1) - GYM_UTC_OFFSET_MS),
    end: new Date(Date.UTC(year, month + 1, 1) - GYM_UTC_OFFSET_MS),
  };
}

/** "2026-12-14": the calendar day of this moment at the gym. */
export function gymDayKey(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: GYM_TIME_ZONE });
}

/** Start (inclusive) and end (exclusive) of the gym's calendar day that contains the moment. */
export function gymDayRange(date: Date): { start: Date; end: Date } {
  const local = new Date(date.getTime() + GYM_UTC_OFFSET_MS);
  const start =
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - GYM_UTC_OFFSET_MS;
  return { start: new Date(start), end: new Date(start + DAY_MS) };
}
