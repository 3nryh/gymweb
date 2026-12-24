import type { Context, ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ZodError } from "zod";
import { AppError } from "../lib/errors";
import { logger } from "../lib/logger";

function corsHeaders(c: Context): Record<string, string> {
  const origin = c.req.header("Origin");
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
  };
}

export const errorHandler: ErrorHandler = (c) => {
  const err = c.error;

  if (err instanceof AppError) {
    return c.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      err.status as ContentfulStatusCode,
      corsHeaders(c),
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
      corsHeaders(c),
    );
  }

  if (err instanceof HTTPException) {
    const res = err.getResponse();
    const headers = corsHeaders(c);
    for (const [key, value] of Object.entries(headers)) {
      res.headers.set(key, value);
    }
    return res;
  }

  logger.error(`Unhandled error on ${c.req.method} ${c.req.path}`, err);
  return c.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, 500, corsHeaders(c));
};

export const notFoundHandler = (c: Context) =>
  c.json(
    { error: { code: "NOT_FOUND", message: `Route ${c.req.method} ${c.req.path} not found` } },
    404,
    corsHeaders(c),
  );


