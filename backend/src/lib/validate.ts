/* eslint-disable @typescript-eslint/no-explicit-any */
import { zValidator } from "@hono/zod-validator";
import { AppError } from "./errors";

/**
 * zValidator with our own error format: failed validation becomes a 400 with
 * { error: { code: "VALIDATION_ERROR", details: [{ path, message }] } }.
 * Usage: app.post("/", validate("json", mySchema), handler)
 */
export const validate = ((target: any, schema: any) =>
  zValidator(target, schema, (result: any) => {
    if (!result.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Invalid input",
        result.error.issues.map((i: any) => ({
          path: i.path.map(String).join("."),
          message: i.message,
        })),
      );
    }
  })) as unknown as typeof zValidator;
