import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(200),
  message: z.string().trim().min(10, "Write at least a few words").max(2000),
  // Hidden "honeypot" field: real visitors never see it, so it stays empty. Bots fill it in.
  website: z.string().max(200).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
