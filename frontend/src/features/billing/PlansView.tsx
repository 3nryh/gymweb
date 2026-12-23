import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonStyles } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Modal } from "../../components/ui/Modal";
import { Spinner } from "../../components/ui/Spinner";
import { useMe } from "../../hooks/useMe";
import { usePlans, type Plan } from "../../hooks/usePlans";
import { useChangePlan, useStartCheckout, useSubscription } from "../../hooks/useSubscription";
import { errorMessage } from "../../lib/api";
import { cn } from "../../lib/cn";
import { formatDate, formatMoney } from "../../lib/format";
import { toast } from "../../store/ui";

export function PlansView() {
  const { data: me } = useMe();
  const plans = usePlans();
  const subscription = useSubscription(!!me);
  const startCheckout = useStartCheckout();
  const changePlan = useChangePlan();
  const [switchTo, setSwitchTo] = useState<Plan | null>(null);

  const current = subscription.data ?? null;
  const busyPlanId = startCheckout.isPending
    ? startCheckout.variables
    : changePlan.isPending
      ? changePlan.variables?.planId
      : null;

  async function choose(plan: Plan) {
    try {
      const checkout = await startCheckout.mutateAsync(plan.id);
      window.location.assign(checkout.checkoutUrl);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function confirmSwitch() {
    if (!switchTo || !current) return;
    try {
      const checkout = await changePlan.mutateAsync({
        subscriptionId: current.id,
        planId: switchTo.id,
      });
      window.location.assign(checkout.checkoutUrl);
    } catch (err) {
      setSwitchTo(null);
      toast.error(errorMessage(err));
    }
  }

  if (plans.isLoading) {
    return (
      <div className="flex justify-center py-16 text-navy-900">
        <Spinner />
      </div>
    );
  }

  if (plans.isError || !plans.data) {
    return (
      <EmptyState
        icon="âš ï¸"
        title="Could not load plans"
        description="The server may be waking up. Give it a moment and try again."
        action={<Button onClick={() => plans.refetch()}>Try again</Button>}
      />
    );
  }

  if (plans.data.length === 0) {
    return <EmptyState icon="ðŸ-“ï¸" title="No plans available yet" />;
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.data.map((plan, index) => {
          const isCurrent = current?.plan.id === plan.id;
          const popular = plans.data.length === 3 && index === 1;

          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col rounded-2xl border bg-white p-6 shadow-sm",
                popular ? "border-gold-500 ring-1 ring-gold-500" : "border-gold-500",
              )}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-navy-900">{plan.name}</h3>
                {popular && <Badge tone="info">Popular</Badge>}
                {isCurrent && <Badge tone="success">Your plan</Badge>}
              </div>

              <p className="mt-4">
                <span className="text-3xl font-extrabold tracking-tight text-navy-900">
                  {formatMoney(plan.priceMinor, plan.currency)}
                </span>
                <span className="text-sm text-navy-900"> / {plan.intervalDays} days</span>
              </p>

              {plan.description && <p className="mt-3 text-sm text-navy-900">{plan.description}</p>}

              <ul className="mt-4 space-y-1.5 text-sm text-navy-900">
                <li>
                  âœ“{" "}
                  {plan.classLimitPerMonth === null
                    ? "Unlimited classes"
                    : `${plan.classLimitPerMonth} classes per month`}
                </li>
                <li>âœ“ Full gym floor access</li>
              </ul>

              <div className="mt-6 flex-1" />

              {!me ? (
                <Link
                  to="/login"
                  search={{ redirect: "/app/plans" }}
                  className={buttonStyles(popular ? "primary" : "secondary")}
                >
                  Sign in to choose
                </Link>
              ) : isCurrent ? (
                <Button variant="secondary" disabled>
                  {current?.cancelAtPeriodEnd && current.currentPeriodEnd
                    ? `Ends ${formatDate(current.currentPeriodEnd)}`
                    : "Current plan"}
                </Button>
              ) : current ? (
                <Button
                  variant={popular ? "primary" : "secondary"}
                  loading={busyPlanId === plan.id}
                  onClick={() => setSwitchTo(plan)}
                >
                  Switch to {plan.name}
                </Button>
              ) : (
                <Button
                  variant={popular ? "primary" : "secondary"}
                  loading={busyPlanId === plan.id}
                  disabled={subscription.isLoading}
                  onClick={() => choose(plan)}
                >
                  Choose {plan.name}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={!!switchTo}
        onClose={() => setSwitchTo(null)}
        title={switchTo ? `Switch to ${switchTo.name}?` : "Switch plan"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSwitchTo(null)}>
              Not now
            </Button>
            <Button loading={changePlan.isPending} onClick={confirmSwitch}>
              Continue to payment
            </Button>
          </>
        }
      >
        <p>
          Your new plan starts as soon as the payment goes through and replaces your current one.
          Days left on your current plan are not credited.
        </p>
      </Modal>
    </>
  );
}

