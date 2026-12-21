import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { useUi } from "../../../store/ui";

const COLORS = ["#ea580c", "#f97316", "#0f172a", "#facc15", "#22c55e", "#38bdf8"];

function Confetti({ seed }: { seed: number }) {
  // New random pieces for every celebration
  const pieces = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const angle = Math.random() * Math.PI * 2;
        const distance = 140 + Math.random() * 220;
        return {
          key: `${seed}-${i}`,
          x: Math.cos(angle) * distance,
          // a little extra fall so it looks like gravity
          y: Math.sin(angle) * distance + 90,
          rotate: Math.random() * 720 - 360,
          duration: 1.1 + Math.random() * 0.9,
          color: COLORS[i % COLORS.length]!,
        };
      }),
    [seed],
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute left-1/2 top-1/2">
        {pieces.map((p) => (
          <motion.span
            key={p.key}
            className="absolute block h-3 w-1.5 rounded-sm"
            style={{ backgroundColor: p.color }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            animate={{ x: p.x, y: p.y, rotate: p.rotate, opacity: 0 }}
            transition={{ duration: p.duration, ease: "easeOut" }}
          />
        ))}
      </div>
    </div>
  );
}

/** Full-screen celebration. Open it with celebrate("🏆", "New personal record!") from store/ui. */
export function PRCelebration() {
  const celebration = useUi((s) => s.celebration);
  const dismiss = useUi((s) => s.dismissCelebration);
  const reduce = useReducedMotion();

  return (
    <AnimatePresence>
      {celebration && (
        <motion.div
          key={celebration.id}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/30 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={dismiss}
          role="status"
          aria-live="polite"
        >
          {!reduce && <Confetti seed={celebration.id} />}
          <motion.div
            className="relative max-w-sm rounded-2xl bg-white px-8 py-7 text-center shadow-2xl"
            initial={reduce ? false : { scale: 0.6, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
          >
            <div className="text-6xl" aria-hidden="true">
              {celebration.emoji}
            </div>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">{celebration.title}</h2>
            {celebration.subtitle && <p className="mt-1 text-sm text-slate-600">{celebration.subtitle}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
