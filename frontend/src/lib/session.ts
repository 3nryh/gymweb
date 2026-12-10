import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, toApiError } from "./api";
import { authClient, clearToken, getToken } from "./authClient";
import { queryClient } from "./queryClient";

export type Me = InferResponseType<typeof api.v1.me.$get, 200>["data"];

export const meKey = ["me"] as const;

/** Returns the signed-in user, or null when there is no valid session. */
async function fetchMe(): Promise<Me | null> {
  if (!getToken()) return null;

  const res: Response = await api.v1.me.$get();
  if (res.status === 401 || res.status === 403) {
    clearToken();
    return null;
  }
  if (!res.ok) throw await toApiError(res);

  const body = (await res.json()) as { data: Me };
  return body.data;
}

export const meQuery = queryOptions({
  queryKey: meKey,
  queryFn: fetchMe,
  staleTime: 5 * 60_000,
});

/** Call after sign-in: forces a fresh /v1/me and returns it. */
export function refreshMe(): Promise<Me | null> {
  return queryClient.fetchQuery({ ...meQuery, staleTime: 0 });
}

export async function logout(): Promise<void> {
  try {
    await authClient.signOut();
  } catch {
    // even if the network call fails we still sign out locally
  }
  clearToken();
  queryClient.clear();
  queryClient.setQueryData(meKey, null);
}

/** Only allow redirects to paths inside this site (blocks "https://evil.com" and "//evil.com"). */
export function safeRedirect(value?: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export function homeFor(me: Me): "/admin" | "/app" {
  return me.role === "admin" ? "/admin" : "/app";
}
