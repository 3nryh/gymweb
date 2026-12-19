import { z } from "zod";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DATABASE_URL_DIRECT: z.string().min(1, "DATABASE_URL_DIRECT is required"),
    FRONTEND_URL: z.string().url().default("http://localhost:5173"),

    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),

    MAILJET_API_KEY: z.string().optional(),
    MAILJET_SECRET_KEY: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default("Gym App <no-reply@gymapp.local>"),

    PAYMENT_PROVIDER: z.enum(["mock", "paystack"]).default("mock"),
    PAYSTACK_SECRET_KEY: z.string().optional(),

    // Protects POST /internal/jobs/run. Without it the endpoint is switched off.
    JOBS_SECRET: z.string().min(16, "JOBS_SECRET must be at least 16 characters").optional(),
  })
  .superRefine((val, ctx) => {
    if (val.PAYMENT_PROVIDER === "paystack" && !val.PAYSTACK_SECRET_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["PAYSTACK_SECRET_KEY"],
        message: "PAYSTACK_SECRET_KEY is required when PAYMENT_PROVIDER=paystack",
      });
    }

    const hasHttpsApiKey = Boolean(
      val.MAILJET_API_KEY || val.RESEND_API_KEY,
    );

    if ((val.MAILJET_API_KEY && !val.MAILJET_SECRET_KEY) || (!val.MAILJET_API_KEY && val.MAILJET_SECRET_KEY)) {
      ctx.addIssue({
        code: "custom",
        path: ["MAILJET_API_KEY"],
        message: "MAILJET_API_KEY and MAILJET_SECRET_KEY must be set together",
      });
    }

    if (val.NODE_ENV === "production" && !hasHttpsApiKey) {
      const fromEmail = val.EMAIL_FROM.match(/<([^>]+)>/)?.[1] ?? val.EMAIL_FROM;
      const domain = fromEmail.split("@")[1] ?? "";
      if (
        !domain ||
        domain === "localhost" ||
        domain.endsWith(".local") ||
        domain.startsWith("example.")
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["EMAIL_FROM"],
          message: "EMAIL_FROM must use a real deliverable domain in production",
        });
      }
    }
  });

// Treat empty strings in .env (e.g. "SMTP_PORT=") as "not set".
const raw = Object.fromEntries(
  Object.entries(typeof process !== "undefined" ? process.env : {}).filter(([, v]) => v !== ""),
);
const parsed = schema.safeParse(raw);

if (!parsed.success) {
  const messages = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Invalid environment variables:\n${messages}`);
}

export const env = parsed.data;
export type Env = typeof env;
