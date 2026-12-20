import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  hint?: string;
};

export function Select({ label, error, hint, id, className, children, ...rest }: Props) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <div className="space-y-1">
      <label htmlFor={selectId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        className={cn(
          "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-2 focus:outline-offset-0",
          error ? "border-red-400 focus:outline-red-500" : "border-slate-300 focus:outline-brand-500",
          "dark:bg-slate-800 dark:border-slate-600 dark:text-white",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}
