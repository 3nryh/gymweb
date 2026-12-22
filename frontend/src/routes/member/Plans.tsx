import { PlansView } from "../../features/billing/PlansView";

export function MemberPlans() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">Choose your plan</h2>
        <p className="text-navy-900">Switch plans any time. Your new plan starts once paid.</p>
      </div>
      <PlansView />
    </div>
  );
}

