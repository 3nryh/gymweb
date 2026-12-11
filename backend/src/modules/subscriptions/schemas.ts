import { z } from "zod";

export const subscribeSchema = z.object({ planId: z.string().uuid() });
export const idParamSchema = z.object({ id: z.string().uuid() });
