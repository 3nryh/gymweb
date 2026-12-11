import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Badge, type BadgeTone } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import {
  paymentsKey,
  usePayments,
  useRetryPayment,
  verifyPayment,
  type Payment,
} from "../../hooks/usePayments";
import { subscriptionKey } from "../../hooks/useSubscription";
import { errorMessage } from "../../lib/api";
import { formatDate, formatMoney } from "../../lib/format";
import { toast } from "../../store/ui";
import { useMediaQuery } from "../../hooks/useMediaQuery";

const tones: Record<string, BadgeTone> = {
  succeeded: "success",
  pending: "warning",
  failed: "danger",
};

const labels: Record<string, string> = {
  succeeded: "Paid",
  pending: "Pending",
  failed: "Failed",
};

type Props = {
  pageSize?: number;
  /** Short list (for the dashboard): no table, no paging, no actions */
  compact?: boolean;
};

export function PaymentHistory({ pageSize = 10, compact = false }: Props) {
  const [page, setPage] = useState(1);
  const payments = usePayments(page, pageSize);
  const retry = useRetryPayment();
  const queryClient = useQueryClient();
  const [checking, setChecking] = useState<string | null>(null);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const showCompact = compact || isMobile;

  async function onRetry(paymentId: string) {
    try {
      const checkout = await retry.mutateAsync(paymentId);
      window.location.assign(checkout.checkoutUrl);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function onCheck(reference: string) {
    setChecking(reference);
    try {
      const result = await verifyPayment(reference);
      await queryClient.invalidateQueries({ queryKey: paymentsKey });
      await queryClient.invalidateQueries({ queryKey: subscriptionKey });
      if (result.status === "pending") toast.info("Still waiting for confirmation from the provider.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setChecking(null);
    }
  }

  if (payments.isLoading) {
    return (
      <div className="flex justify-center py-8 text-slate-500">
        <Spinner />
      </div>
    );
  }

  if (payments.isError || !payments.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load your payments"
        action={<Button onClick={() => payments.refetch()}>Try again</Button>}
      />
    );
  }

  const { data: rows, meta } = payments.data;

  if (rows.length === 0) {
    return (
      <EmptyState
        icon="🧾"
        title="No payments yet"
        description="When you pay for a plan, the receipt shows up here."
      />
    );
  }

  if (showCompact) {
    return (
      <ul className="divide-y divide-slate-100">
        {rows.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-slate-900 truncate">{p.planName}</p>
              <p className="text-xs text-slate-500">{formatDate(p.createdAt)}</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-medium text-slate-900 whitespace-nowrap">
                {formatMoney(p.amountMinor, p.currency)}
              </span>
              <Badge tone={tones[p.status] ?? "neutral"}>{labels[p.status] ?? p.status}</Badge>
              {p.status === "failed" && ["pending", "past_due", "active"].includes(p.subscriptionStatus) && (
                <Button size="sm" variant="secondary" loading={retry.isPending} onClick={() => onRetry(p.id)}>
                  Pay again
                </Button>
              )}
              {p.status === "pending" && p.provider !== "mock" && (
                <Button
                  size="sm"
                  variant="ghost"
                  loading={checking === p.reference}
                  onClick={() => onCheck(p.reference)}
                >
                  Check status
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  }

  const canRetry = (p: Payment) =>
    p.status === "failed" && ["pending", "past_due", "active"].includes(p.subscriptionStatus);

  return (
    <div className="space-y-3">
      <div className="hidden sm:block">
        <Table>
          <THead>
            <Tr>
              <Th>Date</Th>
              <Th>Plan</Th>
              <Th>Amount</Th>
              <Th>Status</Th>
              <Th />
            </Tr>
          </THead>
          <TBody>
            {rows.map((p) => (
              <Tr key={p.id}>
                <Td className="whitespace-nowrap">{formatDate(p.createdAt)}</Td>
                <Td>{p.planName}</Td>
                <Td className="whitespace-nowrap font-medium">{formatMoney(p.amountMinor, p.currency)}</Td>
                <Td>
                  <Badge tone={tones[p.status] ?? "neutral"}>{labels[p.status] ?? p.status}</Badge>
                </Td>
                <Td className="text-right">
                  {canRetry(p) && (
                    <Button size="sm" variant="secondary" loading={retry.isPending} onClick={() => onRetry(p.id)}>
                      Pay again
                    </Button>
                  )}
                  {p.status === "pending" && p.provider !== "mock" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={checking === p.reference}
                      onClick={() => onCheck(p.reference)}
                    >
                      Check status
                    </Button>
                  )}
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </div>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((n) => n + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}