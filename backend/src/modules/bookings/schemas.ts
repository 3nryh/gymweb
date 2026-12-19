import { z } from "zod";

export const bookSchema = z.object({ sessionId: z.string().uuid() });
export const idParamSchema = z.object({ id: z.string().uuid() });
export const sessionParamSchema = z.object({ sessionId: z.string().uuid() });
