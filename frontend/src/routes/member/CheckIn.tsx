import { useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { Pager } from "../../features/admin/Pager";
import { QrScanner } from "../../features/checkins/QrScanner";
import { CheckInCard } from "../../features/checkins/CheckInCard";
import { useCheckIn, useCheckInHistory } from "../../hooks/useCheckins";
import { errorMessage } from "../../lib/api";
import { formatWeekdayDateTime } from "../../lib/format";

export function CheckIn() {
  const { code } = useSearch({ strict: false }) as { code?: string };
  const checkIn = useCheckIn();
  const [page, setPage] = useState(1);
  const history = useCheckInHistory(page);
  const [showScanner, setShowScanner] = useState(false);

  // Send the code exactly once, even though React may run effects twice while developing
  const sent = useRef(false);
  useEffect(() => {
    if (code && !sent.current) {
      sent.current = true;
      checkIn.mutate(code);
    }
  }, [code, checkIn]);

  const rows = history.data?.data ?? [];
  const meta = history.data?.meta;

  function handleScanned(code: string) {
    setShowScanner(false);
    checkIn.mutate(code);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">Check-in</h2>
        <p className="text-slate-600">Tell us you are at the gym and keep your streak going.</p>
      </div>

      {code && (
        <div>
          {checkIn.isPending && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-slate-600">
              <Spinner /> Checking you in...
            </div>
          )}
          {checkIn.isSuccess && (
            <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-green-900">
              <p className="font-semibold">
                {checkIn.data.alreadyCheckedIn ? "You were already checked in today." : "You are checked in!"}
              </p>
              <p className="text-sm">Current streak: {checkIn.data.currentStreak} 🔥</p>
            </div>
          )}
          {checkIn.isError && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-900">
              <p className="font-semibold">Could not check you in</p>
              <p className="text-sm">{errorMessage(checkIn.error)}</p>
            </div>
          )}
        </div>
      )}

      <div className="max-w-xl">
        <CheckInCard />
      </div>

      <Card title="Scan the front-desk QR" description="Point your phone camera at the code at the front desk to check in quickly.">
        <Button className="w-full" onClick={() => setShowScanner(true)}>
          Open camera to scan QR
        </Button>
        <p className="mt-3 text-xs text-slate-500">Or check in manually with the button above.</p>
      </Card>

      {showScanner && <QrScanner onScan={handleScanned} onClose={() => setShowScanner(false)} />}

      <Card title="Your visits">
        {history.isLoading ? (
          <div className="flex justify-center py-6 text-slate-500">
            <Spinner />
          </div>
        ) : history.isError ? (
          <EmptyState
            icon="⚠️"
            title="Could not load your visits"
            action={<Button onClick={() => history.refetch()}>Try again</Button>}
          />
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate-500">No visits yet. Check in on your next trip to the gym.</p>
        ) : (
          <div className="space-y-3">
            <ul className="divide-y divide-slate-100">
              {rows.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="font-medium text-navy-900">{formatWeekdayDateTime(v.checkedInAt)}</span>
                  <Badge tone={v.method === "qr" ? "success" : "neutral"}>
                    {v.method === "qr" ? "QR code" : "Button"}
                  </Badge>
                </li>
              ))}
            </ul>
            {meta && <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />}
          </div>
        )}
      </Card>
    </div>
  );
}
