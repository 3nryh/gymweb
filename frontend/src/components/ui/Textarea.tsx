import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
  hint?: string;
};

export function Textarea({ label, error, hint, id, className, ...rest }: Props) {
  const autoId = useId();
  const areaId = id ?? autoId;

  return (
    <div className="space-y-1">
      <label htmlFor={areaId} className="block text-sm font-medium text-navy-900">
        {label}
      </label>
      <textarea
        id={areaId}
        aria-invalid={error ? true : undefined}
        rows={4}
        className={cn(
          "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-navy-900 shadow-sm placeholder:text-navy-900 focus:outline-2 focus:outline-offset-0",
          error ? "border-navy-900 focus:outline-gold-600" : "border-navy-900 focus:outline-navy-900",
          className,
        )}
        {...rest}
      />
      {error ? (
        <p className="text-sm text-gold-600">{error}</p>
      ) : hint ? (
        <p className="text-sm text-navy-900">{hint}</p>
      ) : null}
    </div>
  );
}



