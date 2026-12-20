import { z } from "zod";

export const idParamSchema = z.object({ id: z.string().uuid() });

export const listQuerySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
  unread: z.string().max(5).optional(), // "1" or "true" means only unread
});
