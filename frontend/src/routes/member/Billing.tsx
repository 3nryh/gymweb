import { MembershipCard } from "../../features/billing/MembershipCard";
import { PaymentHistory } from "../../features/billing/PaymentHistory";

export function Billing() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Billing</h2>
        <p className="text-slate-600">Your plan, renewals and payment history.</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <MembershipCard />
        </div>
        <div className="space-y-3 lg:col-span-2">
          <h3 className="text-base font-semibold text-slate-900">Payment history</h3>
          <PaymentHistory />
        </div>
      </div>
    </div>
  );
}
