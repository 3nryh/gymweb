import "dotenv/config";
import { z } from "zod";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DATABASE_URL_DIRECT: z.string().min(1, "DATABASE_URL_DIRECT is required"),
    FRONTEND_URL: z.string().url().default("http://localhost:5173"),

    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),

    // Optional everywhere. Without SMTP the app falls back to a free Ethereal test inbox and
    // prints preview links in the logs (nothing real is delivered). Add real SMTP to send real email.
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    EMAIL_FROM: z.string().default("Gym App <no-reply@gymapp.local>"),

    PAYMENT_PROVIDER: z.enum(["mock", "paystack"]).default("mock"),
    PAYSTACK_SECRET_KEY: z.string().optional(),
    MAILJET_API_KEY: z.string().optional(),
    MAILJET_SECRET_KEY: z.string().optional(),
    // The mock provider lets members mark their own payments as paid. In production this must be
    // switched on deliberately (a demo site), never by accident.
    ALLOW_MOCK_PAYMENTS: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),

    // Protects POST /internal/jobs/run. Without it the endpoint is switched off.
    JOBS_SECRET: z.string().min(16, "JOBS_SECRET must be at least 16 characters").optional(),

    // Which request header carries the visitor's IP address (used by the rate limiter).
    // Behind Cloudflare/Render you may need "cf-connecting-ip". Check with GET /v1/admin/ping.
    CLIENT_IP_HEADER: z.string().min(1).default("x-forwarded-for"),
  })
  .superRefine((val, ctx) => {
    if (val.PAYMENT_PROVIDER === "paystack" && !val.PAYSTACK_SECRET_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["PAYSTACK_SECRET_KEY"],
        message: "PAYSTACK_SECRET_KEY is required when PAYMENT_PROVIDER=paystack",
      });
    }

    if (val.NODE_ENV === "production") {
      if (val.PAYMENT_PROVIDER === "mock" && !val.ALLOW_MOCK_PAYMENTS) {
        ctx.addIssue({
          code: "custom",
          path: ["PAYMENT_PROVIDER"],
          message:
            "The mock provider lets members mark their own payments as paid. In production use PAYMENT_PROVIDER=paystack, or set ALLOW_MOCK_PAYMENTS=true to allow it on purpose (demo sites only).",
        });
      }
      for (const key of ["FRONTEND_URL", "BETTER_AUTH_URL"] as const) {
        if (!val[key].startsWith("https://")) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} must start with https:// in production`,
          });
        }
      }
    }
  });

// Treat empty strings in .env (e.g. "SMTP_PORT=") as "not set".
const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
const parsed = schema.safeParse(raw);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
