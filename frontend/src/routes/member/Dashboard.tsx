/* eslint-disable @typescript-eslint/no-explicit-any -- API data types are loosely typed from TanStack Query; explicit any for map callbacks */
import { Link } from "@tanstack/react-router";
import { Badge } from "../../components/ui/Badge";
import { buttonStyles } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { MembershipCard } from "../../features/billing/MembershipCard";
import { CheckInCard } from "../../features/checkins/CheckInCard";
import { PaymentHistory } from "../../features/billing/PaymentHistory";
import { useMyBookings } from "../../hooks/useBookings";
import { useMe } from "../../hooks/useMe";
import { useSubscription } from "../../hooks/useSubscription";
import { formatDate, formatWeekdayDateTime } from "../../lib/format";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-navy-900/10 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold tracking-tight text-navy-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Dashboard() {
  const { data: me, isLoading } = useMe();
  const { data: sub } = useSubscription();
  const bookings = useMyBookings();

  if (isLoading || !me) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }

  const upcoming = bookings.data?.upcoming ?? [];
  const next = upcoming[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">
          Welcome, {me.name.split(" ")[0]}
        </h2>
        <Badge tone={me.emailVerified ? "success" : "warning"}>
          {me.emailVerified ? "Email verified" : "Email not verified"}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Plan" value={sub ? sub.plan.name : "None"} hint={sub ? undefined : "Choose a plan to start"} />
        <Stat
          label="Days left"
          value={sub ? String(sub.daysLeft) : "-"}
          hint={sub?.currentPeriodEnd ? `Until ${formatDate(sub.currentPeriodEnd)}` : undefined}
        />
        <div className="sm:col-span-2 lg:col-span-1">
          <Stat
            label="Next class"
            value={next ? next.className : "None booked"}
            hint={next ? formatWeekdayDateTime(next.startsAt) : "Find one in Classes"}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MembershipCard />

        <Card
          title="Upcoming classes"
          actions={
            <Link to="/app/bookings" className="text-sm font-medium text-brand-700 hover:underline">
              View all
            </Link>
          }
        >
          {bookings.isLoading ? (
            <div className="flex justify-center py-6 text-slate-500">
              <Spinner />
            </div>
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon="🏋️"
              title="No classes booked"
              action={
                <Link to="/app/classes" className={buttonStyles("primary", "sm")}>
                  Browse classes
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.slice(0, 3).map((b: any) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-navy-900">{b.className}</p>
                    <p className="text-xs text-slate-500">{formatWeekdayDateTime(b.startsAt)}</p>
                  </div>
                  <Badge tone="success">Booked</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CheckInCard />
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
            <dd className="font-medium text-navy-900">{me.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-navy-900">{me.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Member since</dt>
            <dd className="font-medium text-navy-900">{formatDate(me.createdAt)}</dd>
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