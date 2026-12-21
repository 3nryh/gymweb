import { Link } from "@tanstack/react-router";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ErrorState } from "../../components/ui/ErrorState";
import { Spinner } from "../../components/ui/Spinner";
import { StreakBadge } from "../../components/visuals/animations/StreakBadge";
import { useCheckIn, useCheckInSummary } from "../../hooks/useCheckins";
import { errorMessage } from "../../lib/api";
import { celebrate, toast } from "../../store/ui";

const MILESTONES = [3, 7, 14, 30, 60, 100];

export function CheckInCard() {
  const summary = useCheckInSummary();
  const checkIn = useCheckIn();

  async function onCheckIn() {
    try {
      const result = await checkIn.mutateAsync(undefined);
      if (result.alreadyCheckedIn) {
        toast.info("You already checked in today.");
      } else if (MILESTONES.includes(result.currentStreak)) {
        celebrate("🔥", `${result.currentStreak}-day streak!`, "Keep showing up. It adds up.");
      } else {
        toast.success(`Checked in! That is a ${result.currentStreak}-day streak 🔥`);
      }
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (summary.isLoading) {
    return (
      <Card title="Gym check-in">
        <div className="flex justify-center py-6 text-slate-500">
          <Spinner />
        </div>
      </Card>
    );
  }

  if (summary.isError || !summary.data) {
    return (
      <Card title="Gym check-in">
        <ErrorState title="Could not load your check-ins" onRetry={() => summary.refetch()} />
      </Card>
    );
  }

  const s = summary.data;

  return (
    <Card
      title="Gym check-in"
      actions={s.checkedInToday ? <Badge tone="success">Checked in today</Badge> : <Badge>Not yet today</Badge>}
    >
      <StreakBadge days={s.currentStreak} />

      <div className="mt-4 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-2xl font-extrabold tracking-tight text-slate-900">{s.thisMonth}</p>
          <p className="text-xs text-slate-500">visits this month</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-2xl font-extrabold tracking-tight text-slate-900">{s.total}</p>
          <p className="text-xs text-slate-500">visits in total</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button loading={checkIn.isPending} disabled={s.checkedInToday} onClick={onCheckIn}>
          {s.checkedInToday ? "Checked in ✓" : "Check in now"}
        </Button>
        <Link to="/app/check-in" className="text-sm font-medium text-brand-700 hover:underline">
          History
        </Link>
      </div>
      <p className="mt-3 text-xs text-slate-500">Or scan the QR code at the front desk with your phone camera.</p>
    </Card>
  );
}
