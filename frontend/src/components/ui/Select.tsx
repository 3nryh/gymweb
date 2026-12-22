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
      <label htmlFor={selectId} className="block text-sm font-medium text-navy-900 text-navy-900">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        className={cn(
          "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-navy-900 shadow-sm focus:outline-2 focus:outline-offset-0",
          error ? "border-gold-600 focus:outline-gold-600" : "border-gold-500 focus:outline-gold-500",
          "bg-navy-900 border-gold-500 text-white",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p className="text-sm text-gold-600 text-gold-600">{error}</p>
      ) : hint ? (
        <p className="text-sm text-navy-900 text-navy-900">{hint}</p>
      ) : null}
    </div>
  );
}




