import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { Pager } from "../../features/admin/Pager";
import { notificationIcon, notificationLink } from "../../features/notifications/links";
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  type NotificationItem,
} from "../../hooks/useNotifications";
import { errorMessage } from "../../lib/api";
import { cn } from "../../lib/cn";
import { formatDateTime } from "../../lib/format";
import { toast } from "../../store/ui";

export function Notifications() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [onlyUnread, setOnlyUnread] = useState(false);

  const list = useNotifications(page, onlyUnread);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  async function open(n: NotificationItem) {
    try {
      if (!n.readAt) await markRead.mutateAsync(n.id);
    } catch (err) {
      toast.error(errorMessage(err));
    }
    const link = notificationLink(n.type);
    if (link) router.history.push(link);
  }

  async function onMarkAll() {
    try {
      await markAll.mutateAsync();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;
  const anyUnread = rows.some((n) => !n.readAt);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h2>
          <p className="text-slate-600">Payments, reminders and updates about your classes.</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={onlyUnread ? "primary" : "secondary"}
            size="sm"
            onClick={() => {
              setOnlyUnread((v) => !v);
              setPage(1);
            }}
          >
            {onlyUnread ? "Showing unread" : "Show unread only"}
          </Button>
          <Button size="sm" variant="secondary" loading={markAll.isPending} disabled={!anyUnread} onClick={onMarkAll}>
            Mark all as read
          </Button>
        </div>
      </div>

      {list.isLoading ? (
        <div className="flex justify-center py-12 text-slate-500">
          <Spinner />
        </div>
      ) : list.isError ? (
        <EmptyState
          icon="⚠️"
          title="Could not load notifications"
          action={<Button onClick={() => list.refetch()}>Try again</Button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="🔔"
          title={onlyUnread ? "Nothing unread" : "No notifications yet"}
          description="Receipts, reminders and class updates will show up here."
        />
      ) : (
        <>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {rows.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => open(n)}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50",
                    !n.readAt && "bg-brand-50/60",
                  )}
                >
                  <span className="mt-0.5 text-xl" aria-hidden="true">
                    {notificationIcon(n.type)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className={cn("text-sm text-slate-900", !n.readAt && "font-semibold")}>{n.title}</span>
                      {!n.readAt && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />
                      )}
                    </span>
                    {n.body && <span className="mt-0.5 block text-sm text-slate-600">{n.body}</span>}
                    <span className="mt-1 block text-xs text-slate-500">{formatDateTime(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {meta && <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />}
        </>
      )}
    </div>
  );
}
