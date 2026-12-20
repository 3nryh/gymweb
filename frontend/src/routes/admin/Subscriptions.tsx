import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import { Spinner } from "../../components/ui/Spinner";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { ConfirmDialog } from "../../features/admin/ConfirmDialog";
import { Pager } from "../../features/admin/Pager";
import { StatusBadge } from "../../features/admin/labels";
import {
  useAdminSubscriptions,
  useUpdateSubscription,
  type AdminSubscription,
} from "../../hooks/useAdmin";
import { errorMessage } from "../../lib/api";
import { formatDate } from "../../lib/format";
import { toast } from "../../store/ui";

export function AdminSubscriptions() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const subs = useAdminSubscriptions({ status, page });
  const update = useUpdateSubscription();

  const [toCancel, setToCancel] = useState<AdminSubscription | null>(null);
  const [toExtend, setToExtend] = useState<AdminSubscription | null>(null);
  const [days, setDays] = useState("7");
  const [daysError, setDaysError] = useState("");

  async function onCancel() {
    if (!toCancel) return;
    try {
      await update.mutateAsync({ id: toCancel.id, body: { action: "cancel" } });
      toast.success("Membership canceled.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setToCancel(null);
    }
  }

  async function onExtend() {
    if (!toExtend) return;
    const n = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > 90) {
      setDaysError("Enter a whole number from 1 to 90");
      return;
    }
    try {
      await update.mutateAsync({ id: toExtend.id, body: { action: "extend", days: n } });
      toast.success(`Membership extended by ${n} days.`);
      setToExtend(null);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const rows = subs.data?.data ?? [];
  const meta = subs.data?.meta;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Subscriptions</h2>
        <p className="text-slate-600">Every membership, newest first. Extend as a goodwill gesture or cancel.</p>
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
          <option value="active">Active</option>
          <option value="past_due">Payment due</option>
          <option value="pending">Pending</option>
          <option value="canceled">Canceled</option>
          <option value="expired">Expired</option>
        </Select>
      </div>

      {subs.isLoading ? (
        <div className="flex justify-center py-12 text-slate-500">
          <Spinner />
        </div>
      ) : subs.isError ? (
        <EmptyState
          icon="⚠️"
          title="Could not load subscriptions"
          action={<Button onClick={() => subs.refetch()}>Try again</Button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState icon="💳" title="No subscriptions found" />
      ) : (
        <>
          <Table>
            <THead>
              <Tr>
                <Th>Member</Th>
                <Th>Plan</Th>
                <Th>Status</Th>
                <Th>Ends</Th>
                <Th>Created</Th>
                <Th />
              </Tr>
            </THead>
            <TBody>
              {rows.map((s) => {
                const canExtend = s.status === "active" || s.status === "past_due";
                const canCancel = canExtend || s.status === "pending";
                return (
                  <Tr key={s.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{s.userName}</p>
                      <p className="text-xs text-slate-500">{s.userEmail}</p>
                    </Td>
                    <Td>{s.planName}</Td>
                    <Td>
                      <StatusBadge status={s.status} />
                      {s.cancelAtPeriodEnd && s.status === "active" && (
                        <span className="ml-1 text-xs text-slate-500">ending</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap">
                      {s.currentPeriodEnd ? formatDate(s.currentPeriodEnd) : "-"}
                    </Td>
                    <Td className="whitespace-nowrap">{formatDate(s.createdAt)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <div className="flex justify-end gap-2">
                        {canExtend && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setDays("7");
                              setDaysError("");
                              setToExtend(s);
                            }}
                          >
                            Extend
                          </Button>
                        )}
                        {canCancel && (
                          <Button size="sm" variant="ghost" onClick={() => setToCancel(s)}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
          {meta && <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />}
        </>
      )}

      <ConfirmDialog
        open={!!toCancel}
        onClose={() => setToCancel(null)}
        onConfirm={onCancel}
        loading={update.isPending}
        danger
        title="Cancel this membership now?"
        confirmLabel="Cancel membership"
      >
        {toCancel && (
          <p>
            {toCancel.userName}&apos;s {toCancel.planName} plan stops immediately, with no refund. They
            are notified. To let them finish the days they paid for, ask them to cancel from their own
            billing page instead.
          </p>
        )}
      </ConfirmDialog>

      <Modal
        open={!!toExtend}
        onClose={() => setToExtend(null)}
        title="Extend membership"
        footer={
          <>
            <Button variant="secondary" onClick={() => setToExtend(null)} disabled={update.isPending}>
              Cancel
            </Button>
            <Button loading={update.isPending} onClick={onExtend}>
              Extend
            </Button>
          </>
        }
      >
        {toExtend && (
          <div className="space-y-3">
            <p>
              Add free days to {toExtend.userName}&apos;s {toExtend.planName} plan. They are notified.
            </p>
            <Input
              label="Days to add"
              type="number"
              min={1}
              max={90}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              error={daysError}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
