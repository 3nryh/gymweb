import { z } from "zod";

export const idParamSchema = z.object({ id: z.string().uuid() });
export const referenceParamSchema = z.object({ reference: z.string().min(1).max(200) });
export const verifySchema = z.object({ reference: z.string().min(1).max(200) });
export const confirmMockSchema = z.object({ outcome: z.enum(["success", "fail"]) });
