import { z } from "zod";

export const idParamSchema = z.object({ id: z.string().uuid() });

export const exerciseQuerySchema = z.object({
  muscle: z.string().max(40).optional(),
  q: z.string().max(100).optional(),
});

export const logWorkoutSchema = z.object({
  exerciseId: z.string().uuid(),
  /** "YYYY-MM-DD" in the gym's time zone */
  loggedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  sets: z.number().int().min(1, "At least 1 set").max(50),
  reps: z.number().int().min(1, "At least 1 rep").max(500),
  /** 0 for bodyweight exercises */
  weightKg: z.number().min(0).max(1000),
});

export const historyQuerySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
  exerciseId: z.string().uuid().optional(),
});

export const progressQuerySchema = z.object({ exerciseId: z.string().uuid() });
