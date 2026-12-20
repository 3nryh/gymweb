import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Select } from "../../components/ui/Select";
import { Spinner } from "../../components/ui/Spinner";
import { Pager } from "../../features/admin/Pager";
import { StatusBadge } from "../../features/admin/labels";
import { useAdminMessages, useUpdateMessage } from "../../hooks/useAdmin";
import { errorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { toast } from "../../store/ui";

export function AdminMessages() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const messages = useAdminMessages({ status, page });
  const update = useUpdateMessage();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function setMessageStatus(id: string, next: "new" | "read" | "resolved") {
    setBusyId(id);
    try {
      await update.mutateAsync({ id, status: next });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const rows = messages.data?.data ?? [];
  const meta = messages.data?.meta;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Messages</h2>
        <p className="text-slate-600">Messages sent from the contact page. Reply by email, then mark them resolved.</p>
      </div>

      <div className="max-w-xs">
        <Select
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="resolved">Resolved</option>
        </Select>
      </div>

      {messages.isLoading ? (
        <div className="flex justify-center py-12 text-slate-500">
          <Spinner />
        </div>
      ) : messages.isError ? (
        <EmptyState
          icon="⚠️"
          title="Could not load messages"
          action={<Button onClick={() => messages.refetch()}>Try again</Button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState icon="📭" title="No messages" description="When someone writes in, it shows up here." />
      ) : (
        <>
          <ul className="space-y-3">
            {rows.map((m) => (
              <li key={m.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{m.name}</p>
                    <a href={`mailto:${m.email}`} className="text-sm text-brand-700 hover:underline">
                      {m.email}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    {formatDateTime(m.createdAt)}
                    <StatusBadge status={m.status} />
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{m.message}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {m.status !== "read" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyId === m.id}
                      onClick={() => setMessageStatus(m.id, "read")}
                    >
                      Mark as read
                    </Button>
                  )}
                  {m.status !== "resolved" && (
                    <Button size="sm" loading={busyId === m.id} onClick={() => setMessageStatus(m.id, "resolved")}>
                      Mark as resolved
                    </Button>
                  )}
                  {m.status !== "new" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busyId === m.id}
                      onClick={() => setMessageStatus(m.id, "new")}
                    >
                      Mark as new
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {meta && <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />}
        </>
      )}
    </div>
  );
}
