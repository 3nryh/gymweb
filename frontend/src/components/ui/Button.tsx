import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "ghostLight" | "danger" | "navy";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-navy-900 text-white hover:bg-navy-900/90 focus-visible:outline-navy-900",
  secondary:
    "bg-white text-navy-900 ring-1 ring-inset ring-gold-500 hover:bg-white focus-visible:outline-gold-600",
  ghost: "text-navy-900 hover:bg-white focus-visible:outline-gold-500",
  ghostLight: "text-white hover:bg-white/10 focus-visible:outline-gold-500",
  danger: "bg-navy-900 text-white hover:bg-navy-900/90 focus-visible:outline-navy-900",
  navy: "bg-navy-900 text-white hover:bg-navy-900/90 focus-visible:outline-navy-900",
};

const sizes: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};

/** Class string for buttons, so links can look like buttons: <Link className={buttonStyles()} /> */
export function buttonStyles(variant: ButtonVariant = "primary", size: ButtonSize = "md"): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant],
    sizes[size],
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  disabled,
  children,
  type = "button",
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cn(buttonStyles(variant, size), className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}
