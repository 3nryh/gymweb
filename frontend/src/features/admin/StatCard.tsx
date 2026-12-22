type Props = { label: string; value: string; hint?: string };

export function StatCard({ label, value, hint }: Props) {
  return (
    <div className="rounded-xl border border-gold-500 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-navy-900">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-navy-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-navy-900">{hint}</p>}
    </div>
  );
}

