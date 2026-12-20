import { z } from "zod";

export const checkInSchema = z.object({
  /** The code in the front-desk QR. Leave out for a plain "I am here" check-in. */
  code: z.string().max(100).optional(),
});

export const historyQuerySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
});
