import { z } from "zod";

export const updateMeSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
