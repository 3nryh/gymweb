import type { Context, ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ZodError } from "zod";
import { AppError } from "../lib/errors";
import { logger } from "../lib/logger";

export const errorHandler: ErrorHandler = (c) => {
  const err = c.error;

  if (err instanceof AppError) {
    return c.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      err.status as ContentfulStatusCode,
    );
  }

  if (err instanceof ZodError) {
    return c.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        },
      },
      400,
    );
  }

  if (err instanceof HTTPException) {
    return err.getResponse();
  }

  logger.error(`Unhandled error on ${c.req.method} ${c.req.path}`, err);
  return c.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, 500);
};

export const notFoundHandler = (c: Context) =>
  c.json(
    { error: { code: "NOT_FOUND", message: `Route ${c.req.method} ${c.req.path} not found` } },
    404,
  );


