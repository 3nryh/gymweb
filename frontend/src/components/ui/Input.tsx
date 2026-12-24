import { useId, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
};

export function Input({ label, error, hint, id, className, ...rest }: Props) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;

  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-sm font-medium text-navy-900">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className={cn(
          "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-navy-900 shadow-sm",
          "placeholder:text-navy-900 focus:outline-2 focus:outline-offset-0",
          error
            ? "border-gold-600 focus:outline-gold-600"
            : "border-navy-900 focus:outline-navy-900",
          className,
        )}
        {...rest}
      />
      {error ? (
        <p id={messageId} className="text-sm text-gold-600">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-navy-900">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
