import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Modal } from "../../components/ui/Modal";
import { Spinner } from "../../components/ui/Spinner";
import { useCancelSubscription, useResumeSubscription, useSubscription } from "../../hooks/useSubscription";
import { errorMessage } from "../../lib/api";
import { formatDate, formatMoney } from "../../lib/format";
import { toast } from "../../store/ui";

export function MembershipCard() {
  const { data: sub, isLoading, isError, refetch } = useSubscription();
  const cancel = useCancelSubscription();
  const resume = useResumeSubscription();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (isLoading) {
    return (
      <Card title="Membership">
        <div className="flex justify-center py-8 text-slate-500">
          <Spinner />
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card title="Membership">
        <EmptyState
          icon="⚠️"
          title="Could not load your membership"
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      </Card>
    );
  }

  if (!sub) {
    return (
      <Card title="Membership">
        <EmptyState
          icon="💳"
          title="No active plan yet"
          description="Pick a plan to start booking classes."
          action={
            <Link to="/app/plans" className={buttonStyles("primary")}>
              Browse plans
            </Link>
          }
        />
      </Card>
    );
  }

  const end = sub.currentPeriodEnd ? formatDate(sub.currentPeriodEnd) : "-";

  async function onCancel() {
    if (!sub) return;
    try {
      await cancel.mutateAsync(sub.id);
      setConfirmOpen(false);
      toast.success(`Your plan will end on ${end}. You can keep using it until then.`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function onResume() {
    if (!sub) return;
    try {
      await resume.mutateAsync(sub.id);
      toast.success("Great, your plan will stay active.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <Card
      title="Membership"
      actions={
        sub.status === "past_due" ? (
          <Badge tone="warning">Payment due</Badge>
        ) : sub.cancelAtPeriodEnd ? (
          <Badge tone="warning">Ending</Badge>
        ) : (
          <Badge tone="success">Active</Badge>
        )
      }
    >
      <p className="text-2xl font-bold tracking-tight text-slate-900">{sub.plan.name}</p>
      <p className="mt-1 text-sm text-slate-600">
        {formatMoney(sub.plan.priceMinor, sub.plan.currency)} every {sub.plan.intervalDays} days
      </p>
      <p className="mt-3 text-sm text-slate-700">
        {sub.cancelAtPeriodEnd ? `Access until ${end}` : `Paid through ${end}`}
      </p>
      <p className="text-sm text-slate-500">
        {sub.plan.classLimitPerMonth === null
          ? "Unlimited classes"
          : `${sub.plan.classLimitPerMonth} classes per month`}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/app/plans" className={buttonStyles("secondary", "sm")}>
          Change plan
        </Link>
        {sub.cancelAtPeriodEnd ? (
          <Button size="sm" variant="ghost" loading={resume.isPending} onClick={onResume}>
            Keep my plan
          </Button>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirmOpen(true)}>
            Cancel membership
          </Button>
        )}
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Cancel your membership?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Keep it
            </Button>
            <Button variant="danger" loading={cancel.isPending} onClick={onCancel}>
              Cancel membership
            </Button>
          </>
        }
      >
        <p>
          You keep full access until {end}. After that your membership ends and you will need to
          pay again to book classes. You can change your mind any time before then.
        </p>
      </Modal>
    </Card>
  );
}
