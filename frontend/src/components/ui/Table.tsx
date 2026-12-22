import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gold-500 bg-white border-gold-500 bg-navy-900">
      <table className="min-w-full divide-y divide-gold-500 text-sm divide-gold-500">{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="bg-white bg-navy-900">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-gold-500 divide-gold-500">{children}</tbody>;
}

export function Tr({ children }: { children: ReactNode }) {
  return <tr className="hover:bg-white hover:bg-navy-900/50">{children}</tr>;
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-navy-900 text-navy-900",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 text-navy-900 text-navy-900", className)}>{children}</td>;
}



