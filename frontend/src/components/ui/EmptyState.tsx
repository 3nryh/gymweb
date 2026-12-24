import type { ReactNode } from "react";

type Props = {
  icon?: string;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({ icon = "📭", title, description, action }: Props) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-navy-900 bg-white px-6 py-10 text-center border-navy-900 bg-navy-900">
      <div className="text-4xl" aria-hidden="true">
        {icon}
      </div>
      <h3 className="mt-3 text-base font-semibold text-navy-900 text-white">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-navy-900 text-navy-900">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

