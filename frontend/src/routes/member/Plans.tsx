import { PlansView } from "../../features/billing/PlansView";

export function MemberPlans() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Choose your plan</h2>
        <p className="text-slate-600">Switch plans any time. Your new plan starts once paid.</p>
      </div>
      <PlansView />
    </div>
  );
}
