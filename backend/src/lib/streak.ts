const DAY_MS = 24 * 60 * 60 * 1000;

/** Adds days to a "YYYY-MM-DD" date. Pure date arithmetic, no time zones involved. */
export function addDaysToKey(key: string, delta: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!) + delta * DAY_MS).toISOString().slice(0, 10);
}

/** The Monday of the week that contains the date (weeks start on Monday). */
export function mondayOf(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const weekday = new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay(); // 0 = Sunday
  return addDaysToKey(key, -((weekday + 6) % 7));
}

/**
 * Days in a row with activity, counting back from today. If there is nothing yet today the streak
 * still counts through yesterday (the day is not over), so it only breaks after a full missed day.
 */
export function currentStreak(days: Iterable<string>, today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDaysToKey(today, -1);
  let count = 0;
  while (set.has(cursor)) {
    count += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return count;
}
