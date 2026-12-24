import { motion, useReducedMotion } from "motion/react";
import { cn } from "../../../lib/cn";

type Props = { days: number; className?: string };

/** A flame that flickers while the streak is alive. */
export function StreakBadge({ days, className }: Props) {
  const reduce = useReducedMotion();
  const alive = days > 0;

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      {alive && (
        <motion.span
          aria-hidden="true"
          className="inline-block origin-bottom text-3xl"
          animate={!reduce ? { scale: [1, 1.14, 1], rotate: [0, -6, 6, 0] } : undefined}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          🔥
        </motion.span>
      )}
      <span>
        <span className="text-3xl font-extrabold tracking-tight text-navy-900">{days}</span>
        <span className="ml-1 text-sm font-medium text-navy-900">day streak</span>
      </span>
    </span>
  );
}

