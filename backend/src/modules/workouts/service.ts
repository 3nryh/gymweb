/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map/reduce callbacks need explicit any */
import { and, arrayContains, asc, count, desc, eq, gte, ilike, type SQL } from "drizzle-orm";
import { db } from "../../db/client";
import { exercises, workoutLogs } from "../../db/schema";
import { BadRequestError, NotFoundError } from "../../lib/errors";
import { pageMeta, type Pagination } from "../../lib/pagination";
import { likePattern } from "../../lib/search";
import { addDaysToKey, currentStreak, mondayOf } from "../../lib/streak";
import { gymDayKey } from "../../lib/time";

/** Weights are stored as 4-byte floats, so 82.6 can come back as 82.59999847. Tidy them. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Estimated one-rep max (Epley formula): a fair way to compare sets of different weight and reps. */
const epley = (weightKg: number, reps: number) => (weightKg > 0 ? round2(weightKg * (1 + reps / 30)) : 0);

// ---------------------------------------------------------------------------
// Exercise library
// ---------------------------------------------------------------------------

export async function listExercises(f: { muscle?: string; q?: string }) {
  const conditions: SQL[] = [];
  if (f.muscle) conditions.push(arrayContains(exercises.muscleGroups, [f.muscle]));
  if (f.q?.trim()) conditions.push(ilike(exercises.name, likePattern(f.q)));

  return db
    .select({
      id: exercises.id,
      name: exercises.name,
      muscleGroups: exercises.muscleGroups,
      instructions: exercises.instructions,
    })
    .from(exercises)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(exercises.name));
}

// ---------------------------------------------------------------------------
// Logging
// ---------------------------------------------------------------------------

export async function logWorkout(
  userId: string,
  input: { exerciseId: string; loggedOn: string; sets: number; reps: number; weightKg: number },
) {
  const today = gymDayKey(new Date());
  if (input.loggedOn > today) throw new BadRequestError("You cannot log a workout in the future");
  if (input.loggedOn < addDaysToKey(today, -365)) {
    throw new BadRequestError("You can only log workouts from the past year");
  }

  const [exercise] = await db
    .select({ id: exercises.id, name: exercises.name })
    .from(exercises)
    .where(eq(exercises.id, input.exerciseId))
    .limit(1);
  if (!exercise) throw new NotFoundError("Exercise not found");

  // What was the best before this set? (needed to spot a new personal record)
  const before = await db
    .select({ weightKg: workoutLogs.weightKg, reps: workoutLogs.reps })
    .from(workoutLogs)
    .where(and(eq(workoutLogs.userId, userId), eq(workoutLogs.exerciseId, input.exerciseId)));

  const [row] = await db
    .insert(workoutLogs)
    .values({
      userId,
      exerciseId: input.exerciseId,
      loggedOn: input.loggedOn,
      sets: input.sets,
      reps: input.reps,
      weightKg: input.weightKg,
    })
    .returning({ id: workoutLogs.id });
  if (!row) throw new Error("Could not save workout");

  const isFirstTime = before.length === 0;
  const prevBestWeight = before.reduce((best: any, r: any) => Math.max(best, round2(r.weightKg)), 0);
  const prevBestReps = before.reduce((best: any, r: any) => Math.max(best, r.reps), 0);

  // A record is the heaviest weight ever, or for bodyweight work (no weight) the most reps in a set.
  const beatsWeight = input.weightKg > prevBestWeight;
  const beatsReps = prevBestWeight === 0 && input.weightKg === 0 && input.reps > prevBestReps;

  return {
    id: row.id,
    exerciseName: exercise.name,
    isFirstTime,
    isPersonalRecord: !isFirstTime && (beatsWeight || beatsReps),
  };
}

export async function listWorkouts(userId: string, p: Pagination, exerciseId?: string) {
  const where = exerciseId
    ? and(eq(workoutLogs.userId, userId), eq(workoutLogs.exerciseId, exerciseId))
    : eq(workoutLogs.userId, userId);

  const [total] = await db.select({ value: count() }).from(workoutLogs).where(where);

  const rows = await db
    .select({
      id: workoutLogs.id,
      exerciseId: exercises.id,
      exerciseName: exercises.name,
      loggedOn: workoutLogs.loggedOn,
      sets: workoutLogs.sets,
      reps: workoutLogs.reps,
      weightKg: workoutLogs.weightKg,
    })
    .from(workoutLogs)
    .innerJoin(exercises, eq(workoutLogs.exerciseId, exercises.id))
    .where(where)
    .orderBy(desc(workoutLogs.loggedOn), desc(workoutLogs.createdAt))
    .limit(p.pageSize)
    .offset(p.offset);

  return {
    rows: rows.map((r: any) => ({ ...r, weightKg: round2(r.weightKg) })),
    meta: pageMeta(total?.value ?? 0, p),
  };
}

export async function deleteWorkout(userId: string, id: string) {
  const removed = await db
    .delete(workoutLogs)
    .where(and(eq(workoutLogs.id, id), eq(workoutLogs.userId, userId)))
    .returning({ id: workoutLogs.id });
  if (removed.length === 0) throw new NotFoundError("Workout not found");
  return { deleted: true as const };
}

// ---------------------------------------------------------------------------
// Personal records
// ---------------------------------------------------------------------------

type LogRow = {
  exerciseId: string;
  exerciseName: string;
  muscleGroups: string[];
  loggedOn: string;
  sets: number;
  reps: number;
  weightKg: number;
};

async function loadLogs(userId: string, since?: string): Promise<LogRow[]> {
  const conditions: SQL[] = [eq(workoutLogs.userId, userId)];
  if (since) conditions.push(gte(workoutLogs.loggedOn, since));

  const rows = await db
    .select({
      exerciseId: exercises.id,
      exerciseName: exercises.name,
      muscleGroups: exercises.muscleGroups,
      loggedOn: workoutLogs.loggedOn,
      sets: workoutLogs.sets,
      reps: workoutLogs.reps,
      weightKg: workoutLogs.weightKg,
    })
    .from(workoutLogs)
    .innerJoin(exercises, eq(workoutLogs.exerciseId, exercises.id))
    .where(and(...conditions))
    .orderBy(asc(workoutLogs.loggedOn))
    .limit(5000);

  return rows.map((r: any) => ({ ...r, weightKg: round2(r.weightKg) }));
}

export async function getPersonalRecords(userId: string) {
  const logs = await loadLogs(userId);
  const byExercise = new Map<string, LogRow[]>();
  for (const log of logs) byExercise.set(log.exerciseId, [...(byExercise.get(log.exerciseId) ?? []), log]);

  const records = [...byExercise.values()].map((rows) => {
    const first = rows[0]!;

    // Heaviest set; ties go to more reps, then the earlier date (rows are oldest first)
    const heaviest = rows.reduce((best, r) =>
      r.weightKg > best.weightKg || (r.weightKg === best.weightKg && r.reps > best.reps) ? r : best,
    );
    const mostReps = rows.reduce((best, r) => (r.reps > best.reps ? r : best));
    const bestEstimated = rows.reduce((best, r) => Math.max(best, epley(r.weightKg, r.reps)), 0);

    return {
      exerciseId: first.exerciseId,
      exerciseName: first.exerciseName,
      muscleGroups: first.muscleGroups,
      usesWeight: heaviest.weightKg > 0,
      bestWeightKg: heaviest.weightKg,
      bestWeightReps: heaviest.reps,
      bestWeightOn: heaviest.loggedOn,
      bestReps: mostReps.reps,
      bestRepsOn: mostReps.loggedOn,
      estimatedOneRepMaxKg: bestEstimated,
      timesLogged: rows.length,
      lastLoggedOn: rows[rows.length - 1]!.loggedOn,
    };
  });

  // Most recently trained first
  records.sort((a, b) => (a.lastLoggedOn < b.lastLoggedOn ? 1 : a.lastLoggedOn > b.lastLoggedOn ? -1 : 0));
  return records;
}

// ---------------------------------------------------------------------------
// Progress charts
// ---------------------------------------------------------------------------

/** One point per training day for one exercise (last year). */
export async function getExerciseProgress(userId: string, exerciseId: string) {
  const [exercise] = await db
    .select({ id: exercises.id, name: exercises.name })
    .from(exercises)
    .where(eq(exercises.id, exerciseId))
    .limit(1);
  if (!exercise) throw new NotFoundError("Exercise not found");

  const since = addDaysToKey(gymDayKey(new Date()), -365);
  const rows = (await loadLogs(userId, since)).filter((r) => r.exerciseId === exerciseId);

  const byDay = new Map<string, LogRow[]>();
  for (const r of rows) byDay.set(r.loggedOn, [...(byDay.get(r.loggedOn) ?? []), r]);

  const points = [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, day]) => ({
      date,
      bestWeightKg: day.reduce((m, r) => Math.max(m, r.weightKg), 0),
      bestReps: day.reduce((m, r) => Math.max(m, r.reps), 0),
      volumeKg: round2(day.reduce((sum, r) => sum + r.sets * r.reps * r.weightKg, 0)),
      estimatedOneRepMaxKg: day.reduce((m, r) => Math.max(m, epley(r.weightKg, r.reps)), 0),
    }));

  return {
    exercise,
    usesWeight: points.some((p) => p.bestWeightKg > 0),
    points,
  };
}

/** Headline numbers and 12 weeks of training volume (sets x reps x kg) for the progress page. */
export async function getWorkoutSummary(userId: string) {
  const today = gymDayKey(new Date());
  const logs = await loadLogs(userId, addDaysToKey(today, -400));

  const [totals] = await db.select({ value: count() }).from(workoutLogs).where(eq(workoutLogs.userId, userId));

  const days = new Set(logs.map((l) => l.loggedOn));
  const since30 = addDaysToKey(today, -29);
  const daysTrained30 = [...days].filter((d) => d >= since30).length;

  // 12 weeks, oldest first, each labelled with its Monday
  const thisMonday = mondayOf(today);
  const weekStarts = Array.from({ length: 12 }, (_, i) => addDaysToKey(thisMonday, -7 * (11 - i)));
  const volumeByWeek = new Map(weekStarts.map((w) => [w, 0]));
  for (const log of logs) {
    const week = mondayOf(log.loggedOn);
    if (volumeByWeek.has(week)) {
      volumeByWeek.set(week, (volumeByWeek.get(week) ?? 0) + log.sets * log.reps * log.weightKg);
    }
  }

  return {
    totalLogs: totals?.value ?? 0,
    daysTrained30,
    workoutStreak: currentStreak(days, today),
    exercisesTracked: new Set(logs.map((l) => l.exerciseId)).size,
    weeklyVolume: weekStarts.map((week) => ({
      weekStart: week,
      volumeKg: round2(volumeByWeek.get(week) ?? 0),
    })),
  };
}
