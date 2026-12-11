import { hc } from "hono/client";
import type { AppType } from "@backend/app";
import { getToken } from "./authClient";
import { API_URL } from "./config";

/** Fully typed client for our API: api.v1.me.$get(), api.v1.admin.ping.$get(), ... */
export const api = hc<AppType>(API_URL, {
  headers: () => {
    const headers: Record<string, string> = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  },
});

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type ErrorBody = { error?: { code?: string; message?: string; details?: unknown } };

/** Turns a failed response into an ApiError using our { error: { code, message } } format. */
export async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as ErrorBody;
    return new ApiError(
      res.status,
      body?.error?.code ?? "ERROR",
      body?.error?.message ?? (res.statusText || "Request failed"),
      body?.error?.details,
    );
  } catch {
    return new ApiError(
      res.status,
      "ERROR",
      res.statusText || "Request failed",
    );
  }
}

/** Reads { data } from a successful response, or throws an ApiError for a failed one. */
export async function unwrap<T>(res: Response): Promise<T> {
  if (!res.ok) throw await toApiError(res);
  const body = (await res.json()) as { data: T };
  return body.data;
}

/** A message safe to show to the user for any thrown value. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}

export type PageMeta = { page: number; pageSize: number; total: number; totalPages: number };

/** For list endpoints that return { data: [...], meta: {...} }. */
export async function unwrapPage<T>(res: Response): Promise<{ data: T[]; meta: PageMeta }> {
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as { data: T[]; meta: PageMeta };
}
