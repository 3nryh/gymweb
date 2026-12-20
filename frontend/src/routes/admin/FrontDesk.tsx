import { QRCodeSVG } from "qrcode.react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { StatCard } from "../../features/admin/StatCard";
import { useFrontDesk } from "../../hooks/useCheckins";
import { formatDayKey } from "../../lib/format";

export function FrontDesk() {
  const desk = useFrontDesk();

  if (desk.isLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }

  if (desk.isError || !desk.data) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load the front desk code"
        action={<Button onClick={() => desk.refetch()}>Try again</Button>}
      />
    );
  }

  const { code, url, day, checkInsToday } = desk.data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Front desk</h2>
        <p className="text-slate-600">
          Show this code on a screen or print it. Members scan it with their phone camera to check in.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Today's check-in code" description={`Valid for ${formatDayKey(day)} only. It changes every day.`} className="lg:col-span-2">
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <QRCodeSVG value={url} size={260} level="M" />
            </div>
            <p className="text-center text-sm text-slate-600">
              Scan to check in. Code: <code className="font-mono text-slate-900">{code}</code>
            </p>
            <Button variant="secondary" onClick={() => window.print()}>
              Print this page
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <StatCard label="Check-ins today" value={String(checkInsToday)} hint="Updates when you reload" />
          <Card title="How it works">
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
              <li>A member opens their phone camera and points it at the code.</li>
              <li>The link opens the app and checks them in (they sign in first if needed).</li>
              <li>Only members with a running membership can check in.</li>
              <li>Yesterday&apos;s photo of the code stops working at midnight.</li>
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
