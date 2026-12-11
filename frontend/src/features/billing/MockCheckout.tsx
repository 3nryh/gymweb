import { Link, useRouter, useSearch } from "@tanstack/react-router";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { useConfirmMockPayment, usePayment } from "../../hooks/usePayments";
import { errorMessage } from "../../lib/api";
import { formatMoney } from "../../lib/format";
import { toast } from "../../store/ui";

/** Fake checkout used when PAYMENT_PROVIDER=mock. No real money, no card needed. */
export function MockCheckout() {
  const router = useRouter();
  const search = useSearch({ strict: false }) as { reference?: string };
  const reference = search.reference;

  const payment = usePayment(reference);
  const confirm = useConfirmMockPayment();

  function goToResult() {
    router.history.push(`/app/payment/result?reference=${encodeURIComponent(reference ?? "")}`);
  }

  async function finish(outcome: "success" | "fail") {
    if (!reference) return;
    try {
      await confirm.mutateAsync({ reference, outcome });
      goToResult();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (!reference) {
    return (
      <EmptyState
        icon="🧾"
        title="No payment to show"
        action={
          <Link to="/app/plans" className={buttonStyles("primary")}>
            Back to plans
          </Link>
        }
      />
    );
  }

  if (payment.isLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }

  if (payment.isError || !payment.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not find this payment"
        description={payment.error ? errorMessage(payment.error) : undefined}
        action={
          <Link to="/app/plans" className={buttonStyles("primary")}>
            Back to plans
          </Link>
        }
      />
    );
  }

  const p = payment.data;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Test checkout.</strong> This is a simulated payment page. No real money moves.
      </div>

      <Card title="Complete your payment" description={`${p.planName} membership`}>
        <p className="text-3xl font-extrabold tracking-tight text-slate-900">
          {formatMoney(p.amountMinor, p.currency)}
        </p>

        {p.provider !== "mock" ? (
          <p className="mt-4 text-sm text-slate-600">This payment is not a test payment.</p>
        ) : p.status !== "pending" ? (
          <div className="mt-4 space-y-3">
            <Badge tone={p.status === "succeeded" ? "success" : "danger"}>
              Already {p.status === "succeeded" ? "paid" : "failed"}
            </Badge>
            <Button className="w-full" onClick={goToResult}>
              See result
            </Button>
          </div>
        ) : (
          <div className="mt-5 space-y-2">
            <Button className="w-full" loading={confirm.isPending} onClick={() => finish("success")}>
              Pay now (simulate success)
            </Button>
            <Button
              className="w-full"
              variant="secondary"
              disabled={confirm.isPending}
              onClick={() => finish("fail")}
            >
              Simulate a failed payment
            </Button>
            <Link to="/app/plans" className={`${buttonStyles("ghost")} w-full`}>
              Cancel
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
