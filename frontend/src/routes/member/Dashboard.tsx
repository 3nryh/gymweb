import { Link } from "@tanstack/react-router";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { MembershipCard } from "../../features/billing/MembershipCard";
import { useMe } from "../../hooks/useMe";
import { formatDate } from "../../lib/format";

// Membership card is live (Day 4). Payment history and the full billing page arrive on Day 5.
export function Dashboard() {
  const { data: me, isLoading } = useMe();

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

      <div className="grid gap-4 lg:grid-cols-2">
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
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Member since</dt>
              <dd className="font-medium text-slate-900">{formatDate(me.createdAt)}</dd>
            </div>
          </dl>
        </Card>

        <MembershipCard />
      </div>

      <p className="text-sm text-slate-500">
        Just exploring? <Link to="/" className="text-brand-700 hover:underline">Back to the home page</Link>
      </p>
    </div>
  );
}
