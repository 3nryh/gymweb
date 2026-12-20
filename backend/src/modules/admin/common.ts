import { z } from "zod";
import { BadRequestError } from "../../lib/errors";

export const uuidParam = z.object({ id: z.string().uuid() });
export const userIdParam = z.object({ id: z.string().min(1).max(100) });

/** Paging values arrive as text; parsePagination turns them into numbers. */
export const pagedQuery = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

/** Checks a query-string value against a fixed list. Returns undefined when it was not provided. */
export function oneOf<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  label: string,
): T | undefined {
  if (!value) return undefined;
  if (!(allowed as readonly string[]).includes(value)) throw new BadRequestError(`Invalid ${label}`);
  return value as T;
}

export const dateString = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: "Enter a valid date and time" });
