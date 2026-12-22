/* eslint-disable @typescript-eslint/no-explicit-any -- db is `any` in client.ts, so map callbacks need explicit any; unsafe casts used for seed data optional fields */
import { count, eq } from "drizzle-orm";
import { db } from "./client";
import {
  bookings,
  classes,
  classSessions,
  exercises,
  membershipPlans,
  payments,
  subscriptions,
  trainers,
  user,
  waitlistEntries,
  workoutLogs,
} from "./schema";
import { logger } from "../lib/logger";

/**
 * Muscle group vocabulary used everywhere (classes, exercises, and the Day 9 muscle map).
 * chest, shoulders, biceps, triceps, forearms, abs, obliques, traps, lats,
 * lower_back, glutes, quads, hamstrings, calves
 *
 * Users (admin and demo member) are NOT seeded here. Their passwords must be hashed by
 * Better Auth, so they are created on Day 2.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const planSeed = [
  {
    name: "Basic",
    description: "Up to 8 classes a month and full gym floor access.",
    priceMinor: 1_500_000, // NGN 15,000 in kobo
    intervalDays: 30,
    classLimitPerMonth: 8,
  },
  {
    name: "Plus",
    description: "Up to 16 classes a month, plus one free trainer check-in.",
    priceMinor: 2_500_000, // NGN 25,000
    intervalDays: 30,
    classLimitPerMonth: 16,
  },
  {
    name: "Elite",
    description: "Unlimited classes and priority booking.",
    priceMinor: 4_000_000, // NGN 40,000
    intervalDays: 30,
    classLimitPerMonth: null,
  },
];

const trainerSeed = [
  {
    name: "Adaeze Okafor",
    bio: "Strength and conditioning coach with 8 years of experience in powerlifting and general fitness.",
    specialties: ["Strength", "Olympic lifting", "Small-group training"],
  },
  {
    name: "Tunde Bakare",
    bio: "Former amateur boxer who now leads high-intensity and boxing conditioning classes.",
    specialties: ["HIIT", "Boxing", "Conditioning"],
  },
  {
    name: "Amina Yusuf",
    bio: "Certified yoga instructor focused on flexibility, recovery and injury prevention.",
    specialties: ["Yoga", "Mobility", "Recovery"],
  },
  {
    name: "Chidi Eze",
    bio: "Indoor cycling and endurance coach who builds playlists as hard as the climbs.",
    specialties: ["Cycling", "Endurance", "Cardio"],
  },
];

// Weekdays: 0=Sun, 1=Mon ... 6=Sat. Hours are UTC (Nigeria is UTC+1, so 6 UTC = 7:00 local).
type ClassSeed = {
  name: string;
  description: string;
  trainer: string;
  capacity: number;
  muscleGroups: string[];
  difficulty: "beginner" | "intermediate" | "advanced";
  days: number[];
  hourUtc: number;
  minutes: number;
};

const classSeed: ClassSeed[] = [
  {
    name: "HIIT Blast",
    description: "45 minutes of intervals that work the whole body. Bring water and a towel.",
    trainer: "Tunde Bakare",
    capacity: 20,
    muscleGroups: ["quads", "glutes", "abs", "calves"],
    difficulty: "intermediate" as const,
    days: [1, 3, 5],
    hourUtc: 6,
    minutes: 45,
  },
  {
    name: "Strength Foundations",
    description: "Learn the main lifts with coaching on form. Ideal for beginners.",
    trainer: "Adaeze Okafor",
    capacity: 15,
    muscleGroups: ["chest", "lats", "quads", "shoulders"],
    difficulty: "beginner" as const,
    days: [2, 4],
    hourUtc: 17,
    minutes: 60,
  },
  {
    name: "Power Yoga",
    description: "A flowing, strength-focused yoga class that builds balance and control.",
    trainer: "Amina Yusuf",
    capacity: 18,
    muscleGroups: ["abs", "hamstrings", "shoulders", "lower_back"],
    difficulty: "beginner" as const,
    days: [1, 4],
    hourUtc: 18,
    minutes: 60,
  },
  {
    name: "Spin Cycle",
    description: "Music-driven indoor cycling with climbs, sprints and recovery intervals.",
    trainer: "Chidi Eze",
    capacity: 25,
    muscleGroups: ["quads", "calves", "glutes"],
    difficulty: "intermediate" as const,
    days: [2, 6],
    hourUtc: 6,
    minutes: 45,
  },
  {
    name: "Boxing Conditioning",
    description: "Pad work, bag rounds and conditioning circuits. No experience needed.",
    trainer: "Tunde Bakare",
    capacity: 16,
    muscleGroups: ["shoulders", "triceps", "abs", "obliques"],
    difficulty: "intermediate" as const,
    days: [3, 6],
    hourUtc: 17,
    minutes: 60,
  },
  {
    name: "Olympic Lifting",
    description: "Snatch and clean and jerk technique work with progressive loading.",
    trainer: "Adaeze Okafor",
    capacity: 10,
    muscleGroups: ["traps", "quads", "glutes", "shoulders", "lower_back"],
    difficulty: "advanced" as const,
    days: [5, 0],
    hourUtc: 16,
    minutes: 75,
  },
  {
    name: "Mobility and Stretch",
    description: "Gentle mobility work to loosen tight hips, hamstrings and lower back.",
    trainer: "Amina Yusuf",
    capacity: 20,
    muscleGroups: ["hamstrings", "lower_back", "glutes"],
    difficulty: "beginner" as const,
    days: [0, 3],
    hourUtc: 9,
    minutes: 40,
  },
  {
    // Small capacity on purpose: handy for testing the waitlist on Day 6.
    name: "Small-Group Personal Training",
    description: "Maximum of 3 people per session for coaching that feels one-to-one.",
    trainer: "Adaeze Okafor",
    capacity: 3,
    muscleGroups: ["chest", "lats", "biceps", "triceps"],
    difficulty: "intermediate" as const,
    days: [2, 5],
    hourUtc: 12,
    minutes: 50,
  },
];

const exerciseSeed = [
  ["Barbell Back Squat", ["quads", "glutes", "hamstrings", "lower_back"], "Bar on upper back, sit down between the hips, keep the chest up, drive through the whole foot to stand."],
  ["Bench Press", ["chest", "triceps", "shoulders"], "Lie flat, lower the bar to the mid chest with elbows at about 45 degrees, press up to lockout."],
  ["Deadlift", ["hamstrings", "glutes", "lower_back", "traps", "lats"], "Bar over mid foot, flat back, push the floor away and stand tall without leaning back."],
  ["Overhead Press", ["shoulders", "triceps", "traps"], "Bar at the collarbone, squeeze glutes, press straight up and move the head through at the top."],
  ["Pull-Up", ["lats", "biceps", "forearms"], "Hang from the bar, pull the chest toward it by driving the elbows down, lower under control."],
  ["Barbell Row", ["lats", "traps", "biceps", "lower_back"], "Hinge forward with a flat back, pull the bar to the lower ribs, lower slowly."],
  ["Dumbbell Curl", ["biceps", "forearms"], "Elbows pinned to the sides, curl up without swinging, lower for a slow count."],
  ["Tricep Dips", ["triceps", "chest", "shoulders"], "Support yourself on parallel bars, lower until the upper arms are parallel to the floor, press up."],
  ["Push-Up", ["chest", "triceps", "shoulders", "abs"], "Hands under shoulders, body in a straight line, lower the chest to the floor and press back up."],
  ["Plank", ["abs", "obliques", "lower_back", "shoulders"], "Forearms on the floor, body straight from head to heels, brace the core and breathe."],
  ["Russian Twist", ["obliques", "abs"], "Sit with the chest tilted back and feet raised, rotate the torso side to side."],
  ["Walking Lunges", ["quads", "glutes", "hamstrings", "calves"], "Step forward, lower the back knee toward the floor, push through the front heel to the next step."],
  ["Romanian Deadlift", ["hamstrings", "glutes", "lower_back"], "Soft knees, push the hips back with the bar close to the legs, feel the hamstrings stretch, then stand."],
  ["Hip Thrust", ["glutes", "hamstrings"], "Upper back on a bench, drive the hips up until the body is flat, squeeze the glutes at the top."],
  ["Standing Calf Raise", ["calves"], "Rise onto the balls of the feet, pause at the top, lower below the step for a full stretch."],
  ["Lat Pulldown", ["lats", "biceps"], "Pull the bar to the upper chest, elbows down and back, control the way up."],
  ["Lateral Raise", ["shoulders", "traps"], "Raise the dumbbells out to the sides to shoulder height with a slight bend in the elbows."],
  ["Leg Press", ["quads", "glutes", "calves"], "Feet shoulder-width on the platform, lower until the knees reach about 90 degrees, press without locking out."],
  ["Cable Fly", ["chest", "shoulders"], "Slight forward lean, bring the handles together in a hugging arc, squeeze the chest."],
  ["Face Pull", ["shoulders", "traps"], "Pull the rope toward the face with elbows high, pull the ends apart, pause and return slowly."],
  ["Hanging Leg Raise", ["abs", "forearms"], "Hang from the bar, raise straight legs to hip height without swinging, lower slowly."],
  ["Farmer's Carry", ["forearms", "traps", "abs"], "Hold a heavy weight in each hand, stand tall and walk with short, controlled steps."],
] as const;

async function reset() {
  logger.warn("Reset: deleting existing demo data");
  await db.delete(waitlistEntries);
  await db.delete(bookings);
  await db.delete(classSessions);
  await db.delete(classes);
  await db.delete(trainers);
  await db.delete(workoutLogs);
  await db.delete(exercises);
  await db.delete(payments);
  await db.delete(subscriptions);
  await db.delete(membershipPlans);
  // Delete all users except the seeded admin, so there's never more than one admin.
  await db.delete(user).where(eq(user.role, "member"));
  await db.delete(user).where(eq(user.role, "trainer"));
  await db.delete(user).where(eq(user.role, "admin"));
}

async function main() {
  const doReset = process.argv.includes("--reset");
  if (doReset) await reset();

  const [existing] = await db.select({ value: count() }).from(membershipPlans);
  if (existing && existing.value > 0) {
    logger.info("Database already seeded. Use `pnpm db:seed:reset` to wipe and re-seed.");
    return;
  }

  // Plans
  await db.insert(membershipPlans).values(planSeed);
  logger.info(`Inserted ${planSeed.length} plans`);

  // Trainers
  const insertedTrainers = await db.insert(trainers).values(trainerSeed).returning();
  const trainerIdByName = new Map(insertedTrainers.map((t: any) => [t.name, t.id]));
  logger.info(`Inserted ${insertedTrainers.length} trainers`);

  // Classes
  const insertedClasses = await db
    .insert(classes)
    .values(
      classSeed.map((c) => ({
        name: c.name,
        description: c.description,
        trainerId: trainerIdByName.get(c.trainer) ?? null,
        defaultCapacity: c.capacity,
        muscleGroups: c.muscleGroups,
        difficulty: c.difficulty,
      })),
    )
    .returning();
  const classIdByName = new Map(insertedClasses.map((c: any) => [c.name, c.id]));
  logger.info(`Inserted ${insertedClasses.length} classes`);

  // Sessions for the next 14 days
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const sessionRows: (typeof classSessions.$inferInsert)[] = [];

  for (let offset = 1; offset <= 14; offset++) {
    const dayStart = todayUtc + offset * DAY_MS;
    const weekday = new Date(dayStart).getUTCDay();

    for (const c of classSeed) {
      if (!c.days.includes(weekday)) continue;
      const classId = classIdByName.get(c.name);
      if (!classId) continue;
      const startsAt = new Date(dayStart + c.hourUtc * 60 * 60 * 1000);
      const endsAt = new Date(startsAt.getTime() + c.minutes * 60 * 1000);
      sessionRows.push({ classId, startsAt, endsAt, capacity: Number(c.capacity) } as any);
    }
  }

  await db.insert(classSessions).values(sessionRows);
  logger.info(`Inserted ${sessionRows.length} class sessions`);

  // Exercises
  await db.insert(exercises).values(
    exerciseSeed.map(([name, muscleGroups, instructions]) => ({
      name,
      muscleGroups: [...muscleGroups],
      instructions,
    })),
  );
  logger.info(`Inserted ${exerciseSeed.length} exercises`);

  logger.info("Seed complete");
}

main()
  .catch((err) => {
    logger.error("Seed failed", err);
    process.exitCode = 1;
  });
