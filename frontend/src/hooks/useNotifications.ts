import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap, unwrapPage } from "../lib/api";

export type NotificationItem = InferResponseType<
  typeof api.v1.notifications.$get,
  200
>["data"][number];

export const notificationsKey = ["notifications"] as const;

export function useNotifications(page: number, onlyUnread: boolean) {
  return useQuery({
    queryKey: [...notificationsKey, "list", page, onlyUnread],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<NotificationItem>(
        await api.v1.notifications.$get({
          query: { page: String(page), pageSize: "15", unread: onlyUnread ? "1" : undefined },
        }),
      ),
  });
}

/** The number on the bell. Refreshes every minute while the tab is open. */
export function useUnreadCount(enabled = true) {
  return useQuery({
    queryKey: [...notificationsKey, "unread"],
    enabled,
    refetchInterval: 60_000,
    queryFn: async () =>
      (await unwrap<{ count: number }>(await api.v1.notifications["unread-count"].$get())).count,
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap<{ id: string }>(await api.v1.notifications[":id"].read.$patch({ param: { id } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap<{ updated: number }>(await api.v1.notifications["read-all"].$post()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}
