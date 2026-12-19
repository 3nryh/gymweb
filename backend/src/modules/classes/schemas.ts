import { z } from "zod";

export const idParamSchema = z.object({ id: z.string().uuid() });

// Query-string values arrive as text; the service checks and converts them.
export const classListQuerySchema = z.object({
  muscle: z.string().max(40).optional(),
  difficulty: z.string().max(20).optional(),
  trainerId: z.string().uuid().optional(),
});

export const sessionListQuerySchema = z.object({
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
  classId: z.string().uuid().optional(),
  muscle: z.string().max(40).optional(),
  difficulty: z.string().max(20).optional(),
  trainerId: z.string().uuid().optional(),
});
