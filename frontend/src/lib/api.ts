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
  let body: ErrorBody | null = null;
  try {
    body = (await res.json()) as ErrorBody;
  } catch {
    body = null;
  }
  return new ApiError(
    res.status,
    body?.error?.code ?? "ERROR",
    body?.error?.message ?? (res.statusText || "Request failed"),
    body?.error?.details,
  );
}
