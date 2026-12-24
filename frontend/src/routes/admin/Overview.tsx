import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { Button } from "../../components/ui/Button";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { AttendanceChart } from "../../components/charts/AttendanceChart";
import { RevenueChart } from "../../components/charts/RevenueChart";
import { StatCard } from "../../features/admin/StatCard";
import { auditDetail, auditLabel } from "../../features/admin/labels";
import { useAdminAudit, useAdminStats } from "../../hooks/useAdmin";
import { formatDateTime, formatMoney } from "../../lib/format";

export function Overview() {
  const stats = useAdminStats();
  const audit = useAdminAudit(1, 8);

  if (stats.isLoading) {
    return (
      <div className="flex justify-center py-16 text-navy-900">
        <Spinner />
      </div>
    );
  }

  if (stats.isError || !stats.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load the overview"
        action={<Button onClick={() => stats.refetch()}>Try again</Button>}
      />
    );
  }

  const { totals, revenueByDay, attendanceByDay } = stats.data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">Overview</h2>
      </div>

      {/* Mobile: 3 per line (row 1), revenue full width (row 2).
          Desktop: relaxed grid. */}
      <div className="grid gap-4 grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
        <StatCard label="Members" value={String(totals.members)} />
        <StatCard label="Active members" value={String(totals.activeMemberships)} />
        <StatCard
          label="Class fill rate"
          value={`${Math.round(totals.fillRate * 100)}%`}
          hint="Last 30 days"
        />
        <StatCard label="Upcoming bookings" value={String(totals.upcomingBookings)} />
        <StatCard label="Unread messages" value={String(totals.newMessages)} />
        <div className="col-span-full sm:col-span-1">
          <StatCard
            label="Revenue, last 30 days"
            value={formatMoney(totals.revenue30dMinor)}
            hint="Successful payments only"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Revenue" description="Per day, last 30 days">
          <RevenueChart data={revenueByDay} />
        </Card>
        <Card title="Attendance" description="Bookings for classes held in the last 14 days">
          <AttendanceChart data={attendanceByDay} />
        </Card>
      </div>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-navy-900">Recent admin activity</h3>
        {audit.isLoading ? (
          <div className="flex justify-center py-6 text-navy-900">
            <Spinner />
          </div>
        ) : !audit.data || audit.data.data.length === 0 ? (
          <EmptyState icon="📝" title="No activity yet" description="Admin actions are recorded here." />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>What</Th>
              </Tr>
            </THead>
            <TBody>
              {audit.data.data.map((row) => (
                <Tr key={row.id}>
                  <Td className="whitespace-nowrap">{formatDateTime(row.createdAt)}</Td>
                  <Td>{row.actorName ?? "Deleted user"}</Td>
                  <Td>
                    {auditLabel(row.action)}
                    {auditDetail(row.meta) && (
                      <span className="text-navy-900"> · {auditDetail(row.meta)}</span>
                    )}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </section>
    </div>
  );
}

