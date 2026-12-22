import { PlansView } from "../../features/billing/PlansView";

export function PublicPlans() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Membership plans</h1>
        <p className="mt-2 text-navy-900">
          Simple pricing. Pick the plan that matches how often you train and change it any time.
        </p>
      </div>
      <PlansView />
    </div>
  );
}

