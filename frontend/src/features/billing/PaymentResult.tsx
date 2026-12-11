import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearch } from "@tanstack/react-router";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { paymentsKey, useRetryPayment, verifyPayment } from "../../hooks/usePayments";
import { subscriptionKey } from "../../hooks/useSubscription";
import { errorMessage } from "../../lib/api";
import { formatMoney } from "../../lib/format";
import { toast } from "../../store/ui";

/**
 * Where checkout sends the user back to. Paystack adds ?reference=...&trxref=...,
 * the mock checkout adds ?reference=... . We ask the API to check the real status, so this works
 * even if the webhook never reaches us.
 */
export function PaymentResult() {
  const search = useSearch({ strict: false }) as { reference?: string; trxref?: string };
  const reference = search.reference ?? search.trxref;
  const queryClient = useQueryClient();
  const retry = useRetryPayment();

  const result = useQuery({
    queryKey: ["payment", "verify", reference],
    enabled: !!reference,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const payment = await verifyPayment(reference!);
      await queryClient.invalidateQueries({ queryKey: subscriptionKey });
      await queryClient.invalidateQueries({ queryKey: paymentsKey });
      return payment;
    },
  });

  async function onRetry(paymentId: string) {
    try {
      const checkout = await retry.mutateAsync(paymentId);
      window.location.assign(checkout.checkoutUrl);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (!reference) {
    return (
      <EmptyState
        icon="🧾"
        title="Nothing to check"
        description="We could not find a payment reference in this link."
        action={
          <Link to="/app" className={buttonStyles("primary")}>
            Go to dashboard
          </Link>
        }
      />
    );
  }

  if (result.isLoading) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-slate-600">
        <Spinner />
        <p className="text-sm">Confirming your payment...</p>
      </div>
    );
  }

  if (result.isError || !result.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="We could not confirm your payment"
        description={`${errorMessage(result.error)} If money left your account, it will be applied shortly. You can check again.`}
        action={<Button onClick={() => result.refetch()}>Check again</Button>}
      />
    );
  }

  const p = result.data;
  const amount = formatMoney(p.amountMinor, p.currency);

  if (p.status === "succeeded") {
    return (
      <div className="mx-auto max-w-md">
        <Card>
          <div className="text-center">
            <div className="text-5xl" aria-hidden="true">
              🎉
            </div>
            <h2 className="mt-3 text-xl font-bold text-slate-900">Payment received</h2>
            <p className="mt-1 text-sm text-slate-600">
              {amount} for the {p.planName} plan. Your membership is active.
            </p>
            <Link to="/app" className={`${buttonStyles("primary")} mt-6 w-full`}>
              Go to dashboard
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (p.status === "failed") {
    return (
      <div className="mx-auto max-w-md">
        <Card>
          <div className="text-center">
            <div className="text-5xl" aria-hidden="true">
              😕
            </div>
            <h2 className="mt-3 text-xl font-bold text-slate-900">Payment did not go through</h2>
            <p className="mt-1 text-sm text-slate-600">
              Nothing was charged for the {p.planName} plan ({amount}). You can try again.
            </p>
            <div className="mt-6 space-y-2">
              <Button className="w-full" loading={retry.isPending} onClick={() => onRetry(p.id)}>
                Try again
              </Button>
              <Link to="/app/plans" className={`${buttonStyles("ghost")} w-full`}>
                Back to plans
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <EmptyState
      icon="⏳"
      title="Still waiting for confirmation"
      description="Your payment has not been confirmed yet. If you completed it, this can take a moment."
      action={
        <Button loading={result.isFetching} onClick={() => result.refetch()}>
          Check again
        </Button>
      }
    />
  );
}
