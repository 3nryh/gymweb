import { Link } from "@tanstack/react-router";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { MembershipCard } from "../../features/billing/MembershipCard";
import { PaymentHistory } from "../../features/billing/PaymentHistory";
import { useMe } from "../../hooks/useMe";
import { useSubscription } from "../../hooks/useSubscription";
import { formatDate } from "../../lib/format";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Dashboard() {
  const { data: me, isLoading } = useMe();
  const { data: sub } = useSubscription();

  if (isLoading || !me) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Welcome, {me.name.split(" ")[0]} 👋
        </h2>
        <p className="text-slate-600">Here is your account at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Plan" value={sub ? sub.plan.name : "None"} hint={sub ? undefined : "Choose a plan to start"} />
        <Stat
          label="Days left"
          value={sub ? String(sub.daysLeft) : "-"}
          hint={sub?.currentPeriodEnd ? `Until ${formatDate(sub.currentPeriodEnd)}` : undefined}
        />
        <Stat label="Member since" value={formatDate(me.createdAt)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MembershipCard />

        <Card
          title="Recent payments"
          actions={
            <Link to="/app/billing" className="text-sm font-medium text-brand-700 hover:underline">
              View all
            </Link>
          }
        >
          <PaymentHistory pageSize={3} compact />
        </Card>
      </div>

      <Card title="Your account">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium text-slate-900">{me.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900">{me.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Email status</dt>
            <dd>
              <Badge tone={me.emailVerified ? "success" : "warning"}>
                {me.emailVerified ? "Verified" : "Not verified"}
              </Badge>
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
