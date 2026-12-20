import { Link } from "@tanstack/react-router";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { useCheckIn, useCheckInSummary } from "../../hooks/useCheckins";
import { errorMessage } from "../../lib/api";
import { toast } from "../../store/ui";

export function CheckInCard() {
  const summary = useCheckInSummary();
  const checkIn = useCheckIn();

  async function onCheckIn() {
    try {
      const result = await checkIn.mutateAsync(undefined);
      toast.success(
        result.alreadyCheckedIn
          ? "You already checked in today."
          : `Checked in! That is a ${result.currentStreak}-day streak 🔥`,
      );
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

  const s = summary.data;

  return (
    <Card
      title="Gym check-in"
      actions={
        s?.checkedInToday ? <Badge tone="success">Checked in today</Badge> : <Badge>Not yet today</Badge>
      }
    >
      <div className="grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">
            {s ? s.currentStreak : "-"}
          </p>
          <p className="text-xs text-slate-500">day streak 🔥</p>
        </div>
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">{s ? s.thisMonth : "-"}</p>
          <p className="text-xs text-slate-500">visits this month</p>
        </div>
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">{s ? s.total : "-"}</p>
          <p className="text-xs text-slate-500">visits in total</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button loading={checkIn.isPending} disabled={s?.checkedInToday} onClick={onCheckIn}>
          {s?.checkedInToday ? "Checked in ✓" : "Check in now"}
        </Button>
        <Link to="/app/check-in" className="text-sm font-medium text-brand-700 hover:underline">
          History
        </Link>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Or scan the QR code at the front desk with your phone camera.
      </p>
    </Card>
  );
}
